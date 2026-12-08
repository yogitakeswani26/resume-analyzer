import cors from 'cors';
import express from 'express';
import { AddressInfo } from 'net';
import { Server } from 'http';
import { createCorsOptions } from '../cors';

describe('CORS preflight', () => {
  let server: Server;
  let apiUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(cors(createCorsOptions('https://careerlens.example.com', 'https://another.example.com')));
    app.post('/api/v1/auth/login', (_request, response) => response.sendStatus(200));

    server = await new Promise<Server>((resolve) => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    const { port } = server.address() as AddressInfo;
    apiUrl = `http://127.0.0.1:${port}/api/v1/auth/login`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });

  it('allows the current Vercel preview deployment to preflight login', async () => {
    const response = await fetch(apiUrl, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://resume-analyzer-client-psr24k1sz-yogita-keswani.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,authorization',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(
      'https://resume-analyzer-client-psr24k1sz-yogita-keswani.vercel.app',
    );
    expect(response.headers.get('access-control-allow-credentials')).toBe('true');
    expect(response.headers.get('access-control-allow-methods')).toContain('POST');
  });

  it('allows configured frontend origins and rejects unrelated Vercel previews', async () => {
    const allowed = await fetch(apiUrl, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://another.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    const rejected = await fetch(apiUrl, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://unrelated-project-abc123-other-user.vercel.app',
        'Access-Control-Request-Method': 'POST',
      },
    });

    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://another.example.com');
    expect(rejected.headers.get('access-control-allow-origin')).toBeNull();
  });
});
