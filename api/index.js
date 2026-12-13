// Vercel fonksiyonu: build sırasında üretilen Express uygulamasını çalıştırır.
import appPromise from '../server-build/server.mjs';

export default async function handler(req, res) {
  const app = await appPromise;
  return app(req, res);
}
