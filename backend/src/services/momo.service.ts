import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db';
import { transactions, momoCredentials } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import dotenv from 'dotenv';

dotenv.config();

const BASE_URL = 'https://sandbox.momodeveloper.mtn.com';

export class MomoService {
  private subscriptionKey: string;
  private targetEnvironment: string;

  constructor(product: 'collection' | 'disbursement' | 'remittance') {
    // In a real app, keys would come from config/env based on the product
    this.subscriptionKey = process.env[`MTN_${product.toUpperCase()}_SUBSCRIPTION_KEY`] || '';
    this.targetEnvironment = process.env.MTN_TARGET_ENVIRONMENT || 'sandbox';
    console.log(`MomoService initialized for ${product} (${this.targetEnvironment}). Key starts with: ${this.subscriptionKey.substring(0, 4)}...`);
    // Force restart after key update
  }

  /**
   * Provision API User and Key (Sandbox only)
   */
  async provisionSandbox(): Promise<{ apiUser: string; apiKey: string }> {
    const referenceId = uuidv4();
    console.log('Provisioning Sandbox User with Reference ID:', referenceId);
    
    // 1. Create API User
    try {
      const headers = {
        'X-Reference-Id': referenceId,
        'Ocp-Apim-Subscription-Key': this.subscriptionKey,
        'Content-Type': 'application/json'
      };
      const body = {
        providerCallbackHost: process.env.CALLBACK_HOST || 'localhost'
      };
      
      console.log('Requesting API User creation...');
      console.log('Headers:', { ...headers, 'Ocp-Apim-Subscription-Key': '***' + this.subscriptionKey.slice(-4) });
      console.log('Body:', body);

      await axios.post(`${BASE_URL}/v1_0/apiuser`, body, { headers });
      console.log('API User created successfully');
    } catch (error: any) {
      console.error('API User creation failed:', error.response?.data || error.message);
      throw error;
    }

    // 2. Generate API Key
    try {
      const keyResponse = await axios.post(`${BASE_URL}/v1_0/apiuser/${referenceId}/apikey`, {}, {
        headers: {
          'Ocp-Apim-Subscription-Key': this.subscriptionKey
        }
      });
      console.log('API Key generated successfully');
      const apiKey = keyResponse.data.apiKey;

      // Store in DB
      await db.insert(momoCredentials).values({
        apiUser: referenceId,
        apiKey: apiKey,
        subscriptionKey: this.subscriptionKey,
        targetEnvironment: 'sandbox'
      });

      return { apiUser: referenceId, apiKey };
    } catch (error: any) {
      console.error('API Key generation failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get OAuth2 Access Token
   */
  async getAccessToken(): Promise<string> {
    const creds = await db.query.momoCredentials.findFirst({
      where: and(
        eq(momoCredentials.subscriptionKey, this.subscriptionKey),
        eq(momoCredentials.targetEnvironment, this.targetEnvironment)
      )
    });

    if (!creds) {
      if (this.targetEnvironment === 'sandbox') {
        const newCreds = await this.provisionSandbox();
        return this.fetchToken(newCreds.apiUser, newCreds.apiKey);
      }
      throw new Error('MoMo credentials not found for this environment');
    }

    return this.fetchToken(creds.apiUser, creds.apiKey);
  }

  private async fetchToken(apiUser: string, apiKey: string): Promise<string> {
    const auth = Buffer.from(`${apiUser}:${apiKey}`).toString('base64');
    console.log('Fetching OAuth token...');
    try {
      const response = await axios.post(`${BASE_URL}/collection/token/`, {}, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Ocp-Apim-Subscription-Key': this.subscriptionKey
        }
      });
      console.log('OAuth token fetched successfully');
      return response.data.access_token;
    } catch (error: any) {
      console.error('Token fetch failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Request To Pay (Collection v1.0)
   */
  async requestToPay(data: {
    amount: string;
    currency: string;
    externalId: string;
    payerId: string;
    payerMessage: string;
    payeeNote: string;
    callbackUrl?: string;
  }) {
    const referenceId = uuidv4();
    const token = await this.getAccessToken();

    const payload = {
      amount: data.amount,
      currency: data.currency,
      externalId: data.externalId,
      payer: {
        partyIdType: 'MSISDN',
        partyId: data.payerId
      },
      payerMessage: data.payerMessage,
      payeeNote: data.payeeNote
    };

    const headers: any = {
      'Authorization': `Bearer ${token}`,
      'X-Reference-Id': referenceId,
      'X-Target-Environment': this.targetEnvironment,
      'Ocp-Apim-Subscription-Key': this.subscriptionKey,
      'Content-Type': 'application/json'
    };

    if (data.callbackUrl) {
      headers['X-Callback-Url'] = data.callbackUrl;
    }

    await axios.post(`${BASE_URL}/collection/v1_0/requesttopay`, payload, { headers });

    // Save to ledger
    await db.insert(transactions).values({
      referenceId,
      externalId: data.externalId,
      phoneNumber: data.payerId,
      amount: parseFloat(data.amount),
      currency: data.currency,
      status: 'PENDING',
      type: 'COLLECTION_V1',
      targetEnvironment: this.targetEnvironment
    });

    return { referenceId };
  }

  /**
   * Create Payment (Collection v2.0)
   */
  async createPaymentV2(data: {
    amount: string;
    currency: string;
    externalTransactionId: string;
    customerReference: string;
    serviceProviderUserName: string;
    callbackUrl?: string;
  }) {
    const referenceId = uuidv4();
    const token = await this.getAccessToken();

    const payload = {
      externalTransactionId: data.externalTransactionId,
      money: {
        amount: data.amount,
        currency: data.currency
      },
      customerReference: data.customerReference,
      serviceProviderUserName: data.serviceProviderUserName
    };

    const headers: any = {
      'Authorization': `Bearer ${token}`,
      'X-Reference-Id': referenceId,
      'X-Target-Environment': this.targetEnvironment,
      'Ocp-Apim-Subscription-Key': this.subscriptionKey,
      'Content-Type': 'application/json'
    };

    if (data.callbackUrl) {
      headers['X-Callback-Url'] = data.callbackUrl;
    }

    await axios.post(`${BASE_URL}/collection/v2_0/payment`, payload, { headers });

    // Save to ledger
    await db.insert(transactions).values({
      referenceId,
      externalId: data.externalTransactionId,
      phoneNumber: data.customerReference,
      amount: parseFloat(data.amount),
      currency: data.currency,
      status: 'PENDING',
      type: 'COLLECTION_V2',
      targetEnvironment: this.targetEnvironment
    });

    return { referenceId };
  }

  /**
   * Get Transaction Status (Detects v1 or v2)
   */
  async getStatus(referenceId: string) {
    const token = await this.getAccessToken();
    
    // Find transaction to determine type
    const tx = await db.query.transactions.findFirst({
      where: eq(transactions.referenceId, referenceId)
    });

    const version = tx?.type === 'COLLECTION_V2' ? 'v2_0/payment' : 'v1_0/requesttopay';
    const endpoint = `${BASE_URL}/collection/${version}/${referenceId}`;

    const response = await axios.get(endpoint, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Target-Environment': this.targetEnvironment,
        'Ocp-Apim-Subscription-Key': this.subscriptionKey
      }
    });

    // Update DB
    await db.update(transactions)
      .set({ 
        status: response.data.status,
        rawResponse: JSON.stringify(response.data),
        updatedAt: new Date().toISOString()
      })
      .where(eq(transactions.referenceId, referenceId));

    return response.data;
  }
}
