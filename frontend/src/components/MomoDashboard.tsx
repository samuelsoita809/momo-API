import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Grid, 
  Paper, 
  TextField, 
  Button, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Card,
  CardContent
} from '@mui/material';
import { 
  Refresh as RefreshIcon, 
  Send as SendIcon, 
  Payment as PaymentIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  History as HistoryIcon
} from '@mui/icons-material';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api/momo';

interface Transaction {
  referenceId: string;
  phoneNumber: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
}

const MomoDashboard: React.FC = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [amount, setAmount] = useState('100');
  const [currency, setCurrency] = useState('EUR');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleRequestPayment = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_BASE_URL}/request-payment`, {
        amount,
        currency,
        externalId: `spike_${Date.now()}`,
        payerId: phoneNumber,
        payerMessage: 'Spike Payment Request',
        payeeNote: 'MoMo Integration Spike'
      });
      
      const newTx: Transaction = {
        referenceId: response.data.referenceId,
        phoneNumber,
        amount: parseFloat(amount),
        currency,
        status: 'PENDING',
        createdAt: new Date().toISOString()
      };
      
      setTransactions([newTx, ...transactions]);
      setPhoneNumber('');
    } catch (err: any) {
      const errorData = err.response?.data;
      const errorMessage = typeof errorData === 'object' 
        ? (errorData.message || JSON.stringify(errorData)) 
        : (err.message || 'Failed to request payment');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async (id: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/status/${id}`);
      setTransactions(prev => prev.map(tx => 
        tx.referenceId === id ? { ...tx, status: response.data.status } : tx
      ));
    } catch (err) {
      console.error('Status check failed', err);
    }
  };

  // Poll for pending transactions
  useEffect(() => {
    const interval = setInterval(() => {
      transactions.forEach(tx => {
        if (tx.status === 'PENDING') {
          checkStatus(tx.referenceId);
        }
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [transactions]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUCCESSFUL': return 'success';
      case 'FAILED': return 'error';
      case 'PENDING': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ mb: 6, textAlign: 'center' }}>
        <Typography variant="h4" gutterBottom sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <PaymentIcon fontSize="large" /> MTN MoMo Integration Spike
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Validating African Market Multi-Region Payments & Collections
        </Typography>
      </Box>

      <Grid container spacing={4}>
        {/* Payment Request Form */}
        <Grid xs={12} md={4}>
          <Paper sx={{ p: 4 }}>
            <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
              Request Payment
            </Typography>
            
            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            <Box component="form" sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <TextField 
                label="Phone Number" 
                placeholder="2567XXXXXXX" 
                fullWidth 
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                variant="outlined"
              />
              <TextField 
                label="Amount" 
                type="number" 
                fullWidth 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <TextField 
                label="Currency" 
                fullWidth 
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                helperText="Sandbox only supports EUR"
              />
              
              <Button 
                variant="contained" 
                color="primary" 
                size="large"
                fullWidth
                disabled={loading || !phoneNumber}
                onClick={handleRequestPayment}
                startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
              >
                {loading ? 'Processing...' : 'Send Request'}
              </Button>
            </Box>
          </Paper>
        </Grid>

        {/* Transaction Ledger */}
        <Grid xs={12} md={8}>
          <Paper sx={{ p: 4, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6">
                Transaction History
              </Typography>
              <IconButton size="small">
                <RefreshIcon />
              </IconButton>
            </Box>

            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Phone</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Time</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                        <HistoryIcon sx={{ fontSize: 40, opacity: 0.2, mb: 1 }} />
                        <Typography>No transactions yet</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((tx) => (
                      <TableRow key={tx.referenceId}>
                        <TableCell>{tx.phoneNumber}</TableCell>
                        <TableCell>{tx.amount} {tx.currency}</TableCell>
                        <TableCell>
                          <Chip 
                            label={tx.status} 
                            size="small" 
                            color={getStatusColor(tx.status) as any} 
                            icon={tx.status === 'SUCCESSFUL' ? <CheckCircleIcon /> : tx.status === 'FAILED' ? <ErrorIcon /> : undefined}
                          />
                        </TableCell>
                        <TableCell>{new Date(tx.createdAt).toLocaleTimeString()}</TableCell>
                        <TableCell align="right">
                          <Button size="small" onClick={() => checkStatus(tx.referenceId)}>
                            Refresh
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Market Readiness Stats */}
      <Box sx={{ mt: 6 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={4}>
            <Card sx={{ bgcolor: 'rgba(0, 79, 159, 0.1)' }}>
              <CardContent>
                <Typography color="secondary" gutterBottom>Target Market</Typography>
                <Typography variant="h5">Multi-Region (Africa)</Typography>
                <Typography variant="body2" color="text.secondary">UG, GH, RW, ZM, CM</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={{ bgcolor: 'rgba(255, 204, 0, 0.1)' }}>
              <CardContent>
                <Typography color="primary" gutterBottom>Auth Strategy</Typography>
                <Typography variant="h5">Oauth 2.0 + API User</Typography>
                <Typography variant="body2" color="text.secondary">Sandbox Provisioning Enabled</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)' }}>
              <CardContent>
                <Typography sx={{ color: '#4caf50' }} gutterBottom>Resilience</Typography>
                <Typography variant="h5">Polling + Webhooks</Typography>
                <Typography variant="body2" color="text.secondary">Hybrid Reconciliation Architecture</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default MomoDashboard;
