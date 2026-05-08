import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import MomoDashboard from './components/MomoDashboard';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="min-h-screen bg-black text-white">
        <MomoDashboard />
      </div>
    </ThemeProvider>
  );
}

export default App;
