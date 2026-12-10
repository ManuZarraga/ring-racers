import { fileURLToPath } from 'node:url';

export const assetDirectory = fileURLToPath(new URL('../../../assets/', import.meta.url));
