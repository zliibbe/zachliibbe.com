export const HARDCOVER_API_URL = 'https://api.hardcover.app/v1/graphql';

const REQUEST_TIMEOUT_MS = 8000;
const USER_AGENT = 'zachliibbe.com reading widget';

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string }[];
}

function authorizationHeader(): string {
  const token = process.env.HARDCOVER_API_TOKEN?.trim();
  if (!token) {
    throw new Error('HARDCOVER_API_TOKEN is not set');
  }
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
}

// Server-only: the token must never reach the browser
export async function queryHardcover<T>(query: string): Promise<T> {
  const authorization = authorizationHeader();

  const response = await fetch(HARDCOVER_API_URL, {
    method: 'POST',
    headers: {
      authorization,
      'content-type': 'application/json',
      'user-agent': USER_AGENT,
    },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Hardcover HTTP ${response.status}`);
  }

  const json = (await response.json()) as GraphQLResponse<T>;

  const firstError = json.errors?.[0];
  if (firstError) {
    throw new Error(`Hardcover GraphQL error: ${firstError.message}`);
  }
  if (!json.data) {
    throw new Error('Hardcover response had no data');
  }

  return json.data;
}
