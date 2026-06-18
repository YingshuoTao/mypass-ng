// Static configuration. Ported verbatim from src/lib/config.coffee so that
// stored data keys and default options remain compatible with the original
// MyPass extension.
export const config = {
  options_key: '##mypass_options##',
  salt_key: '##salt##',
  options: {
    default: {
      nsym: 0,
      len: 16,
      gen: 1,
      hashes: 8,
    },
  },
  pw: {
    min_size: 8,
    max_size: 20,
  },
};
