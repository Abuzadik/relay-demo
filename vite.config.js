import tailwind from '@tailwindcss/vite';
export default { plugins: [tailwind()], esbuild: { jsx: 'automatic' }, publicDir: false, envDir: false, base: './' };
