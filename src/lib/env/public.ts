export type PublicEnvironment = {
  supabaseUrl: string;
  supabasePublishableKey: string;
};

let cachedPublicEnvironment: PublicEnvironment | undefined;

/** Read and validate browser-safe configuration once per runtime. */
export function getPublicEnvironment(): PublicEnvironment {
  if (cachedPublicEnvironment) return cachedPublicEnvironment;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'Supabase configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must be a valid URL.');
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost') {
    throw new Error('Supabase URL must use HTTPS outside localhost.');
  }

  cachedPublicEnvironment = { supabaseUrl, supabasePublishableKey };
  return cachedPublicEnvironment;
}
