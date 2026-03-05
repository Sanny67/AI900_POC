/** @type {import('next').NextConfig} */
const nextConfig = {
  // Increase the body size limit for file uploads (default is 1mb)
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};

module.exports = nextConfig;
