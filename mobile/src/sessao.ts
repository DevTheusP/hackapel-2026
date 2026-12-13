import * as SecureStore from 'expo-secure-store';

const CHAVE = 'farolpel_token';

/** O token fica no cofre do celular (Keychain / Keystore), nunca no SQLite. */
export const lerToken = () => SecureStore.getItemAsync(CHAVE);
export const guardarToken = (token: string) => SecureStore.setItemAsync(CHAVE, token);
export const apagarToken = () => SecureStore.deleteItemAsync(CHAVE);
