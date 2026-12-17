/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prototype only — production constraints (CDN, WAF, headers) come with T-050/T-066.
  poweredByHeader: false,
};

export default nextConfig;
