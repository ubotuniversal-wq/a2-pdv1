import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, safeStorage, shell } from 'electron';
import log from 'electron-log/main';
import {
  createCustomer,
  createProduct,
  finalizeSale,
  getAppStatus,
  getEnabledPaymentMethods,
  listAccountsReceivable,
  listCustomers,
  listProducts,
  listServiceOrders,
  login,
  receiveAccountPayment,
  saveServiceOrder,
  searchGlobal,
  setupStore,
  summarizeCheckout,
} from './core-db';
import type { SaveLoginPreferencePayload, SavedLoginState } from '../shared/types';

let mainWindow: BrowserWindow | null = null;

log.initialize();
log.transports.console.level = false;
log.transports.file.level = 'info';

function showFatalError(title: string, message: string) {
  try {
    if (dialog?.showErrorBox) {
      dialog.showErrorBox(title, message);
      return;
    }
  } catch {
    // Fall through to stderr only when available.
  }

  try {
    process.stderr.write(`${title}: ${message}\n`);
  } catch {
    // Ignore broken pipes from detached shells.
  }
}

function userDataPath() {
  return app.getPath('userData');
}

function savedLoginPath() {
  return path.join(userDataPath(), 'saved-login.json');
}

function readSavedLogin(): SavedLoginState {
  try {
    const filePath = savedLoginPath();
    if (!fs.existsSync(filePath)) {
      return { email: '', password: '', rememberPassword: false, hasSavedPassword: false };
    }

    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
      email?: string;
      rememberPassword?: boolean;
      encryptedPassword?: string;
    };

    let password = '';
    let hasSavedPassword = false;

    if (raw.encryptedPassword && safeStorage.isEncryptionAvailable()) {
      password = safeStorage.decryptString(Buffer.from(raw.encryptedPassword, 'base64'));
      hasSavedPassword = Boolean(password);
    }

    return {
      email: raw.email || '',
      password,
      rememberPassword: Boolean(raw.rememberPassword && hasSavedPassword),
      hasSavedPassword,
    };
  } catch (error) {
    try {
      log.error('Falha ao ler credenciais salvas', error);
    } catch {}
    return { email: '', password: '', rememberPassword: false, hasSavedPassword: false };
  }
}

function saveLoginPreference(payload: SaveLoginPreferencePayload) {
  const filePath = savedLoginPath();
  const content: { email: string; rememberPassword: boolean; encryptedPassword?: string } = {
    email: payload.email,
    rememberPassword: false,
  };

  if (payload.rememberPassword && payload.password && safeStorage.isEncryptionAvailable()) {
    content.rememberPassword = true;
    content.encryptedPassword = safeStorage.encryptString(payload.password).toString('base64');
  }

  fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
  return readSavedLogin();
}

function clearSavedLogin() {
  const filePath = savedLoginPath();
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  return readSavedLogin();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 920,
    minWidth: 1280,
    minHeight: 760,
    autoHideMenuBar: true,
    backgroundColor: '#f4f7fb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function registerIpc() {
  ipcMain.handle('app:get-status', async () => getAppStatus(userDataPath()));
  ipcMain.handle('auth:get-saved-login', async () => readSavedLogin());
  ipcMain.handle('auth:save-login', async (_event, payload: SaveLoginPreferencePayload) => saveLoginPreference(payload));
  ipcMain.handle('auth:clear-saved-login', async () => clearSavedLogin());
  ipcMain.handle('auth:setup', async (_event, payload) => setupStore(userDataPath(), payload));
  ipcMain.handle('auth:login', async (_event, payload) => login(userDataPath(), payload));
  ipcMain.handle('customers:list', async () => listCustomers(userDataPath()));
  ipcMain.handle('customers:create', async (_event, payload) => createCustomer(userDataPath(), payload));
  ipcMain.handle('products:list', async () => listProducts(userDataPath()));
  ipcMain.handle('products:create', async (_event, payload) => createProduct(userDataPath(), payload));
  ipcMain.handle('accounts:list', async () => listAccountsReceivable(userDataPath()));
  ipcMain.handle('accounts:receive', async (_event, payload) => receiveAccountPayment(userDataPath(), payload));
  ipcMain.handle('service-orders:list', async () => listServiceOrders(userDataPath()));
  ipcMain.handle('service-orders:save', async (_event, payload) => saveServiceOrder(userDataPath(), payload));
  ipcMain.handle('checkout:methods', async () => getEnabledPaymentMethods());
  ipcMain.handle('checkout:summarize', async (_event, payload) => summarizeCheckout(userDataPath(), payload));
  ipcMain.handle('checkout:finalize', async (_event, payload) => finalizeSale(userDataPath(), payload));
  ipcMain.handle('search:global', async (_event, query) => searchGlobal(userDataPath(), query));
  ipcMain.handle('system:open-whatsapp', async (_event, payload: { phone: string; message: string }) => {
    await shell.openExternal(`https://wa.me/${payload.phone}?text=${encodeURIComponent(payload.message)}`);
    return true;
  });
  ipcMain.handle('system:show-shortcuts', async () => {
    dialog.showMessageBoxSync({
      type: 'info',
      title: 'Atalhos',
      message: 'Atalhos principais',
      detail: [
        'Ctrl+K: Busca global',
        'F1: Dinheiro',
        'F2: PIX',
        'F3: Debito',
        'F4: Credito',
        'Alt+1..Alt+6: Garantias rápidas',
        'F8: Ajuda de atalhos',
      ].join('\n'),
    });
  });
}

process.on('uncaughtException', (error) => {
  try {
    log.error(error);
  } catch {
    // Ignore logger transport failures.
  }
  showFatalError('Erro fatal', error.stack || error.message);
});

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.stack || reason.message : String(reason);
  try {
    log.error(message);
  } catch {
    // Ignore logger transport failures.
  }
  showFatalError('Erro assíncrono', message);
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.a2tech.pdvdesktop');
  registerIpc();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
