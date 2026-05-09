import { toast, shortHash } from './ui.js';

export const ARC_TESTNET = {
  chainId: '0x4CF7D2',
  chainName: 'Arc Testnet',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 6 },
  rpcUrls: ['https://rpc.testnet.arc.network'],
  blockExplorerUrls: ['https://testnet.arcscan.app'],
};

let state = { account: null, chainId: null, provider: null };
export function getWallet() { return state; }

export function initWallet({ onConnect } = {}) {
  const btn = document.getElementById('connect-btn');
  state.provider = window.ethereum || null;

  async function connect() {
    if (!state.provider) { toast('No EIP-1193 wallet detected. Try MetaMask / Rabby.', 'err'); return; }
    try {
      const accounts = await state.provider.request({ method: 'eth_requestAccounts' });
      state.account = accounts[0];
      try {
        await state.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: ARC_TESTNET.chainId }] });
      } catch (e) {
        if (e.code === 4902 || /Unrecognized/i.test(e.message || '')) {
          await state.provider.request({ method: 'wallet_addEthereumChain', params: [ARC_TESTNET] });
        } else { throw e; }
      }
      state.chainId = await state.provider.request({ method: 'eth_chainId' });
      btn.textContent = shortHash(state.account, 6, 4);
      btn.classList.add('chip');
      btn.classList.remove('bg-arc-500');
      onConnect?.(state.account);
    } catch (err) {
      console.error(err);
      toast(err.message || 'Connection failed', 'err');
    }
  }

  btn.addEventListener('click', connect);
  state.provider?.on?.('accountsChanged', (a) => {
    state.account = a[0] || null;
    btn.textContent = state.account ? shortHash(state.account, 6, 4) : 'Connect';
  });
  state.provider?.on?.('chainChanged', (c) => { state.chainId = c; });
}

export async function ethCall(method, params = []) {
  const p = state.provider; if (!p) throw new Error('wallet not connected');
  return p.request({ method, params });
}
