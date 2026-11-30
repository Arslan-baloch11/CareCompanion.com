import serverless from 'serverless-http';
import app from '../../server.ts';

const serverlessHandler = serverless(app);

export const handler = async (event: any, context: any) => {
  if (typeof event?.path === 'string' && event.path.startsWith('/.netlify/functions/api')) {
    const stripped = event.path.slice('/.netlify/functions/api'.length);
    event.path = `/api${stripped === '' || stripped.startsWith('/') ? stripped : `/${stripped}`}`;
  }
  if (typeof event?.rawUrl === 'string') {
    event.rawUrl = event.rawUrl.replace('/.netlify/functions/api', '/api');
  }
  return serverlessHandler(event, context);
};
