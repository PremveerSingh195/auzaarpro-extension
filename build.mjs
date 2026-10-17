import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import fs from 'fs';

async function buildExtension() {
  console.log('🚀 Building Auzaar Pro Chrome Extension...');

  // 1. Prepare dist directory
  if (fs.existsSync('dist')) {
    fs.rmSync('dist', { recursive: true, force: true });
  }
  fs.mkdirSync('dist', { recursive: true });

  // 2. Build Popup
  console.log('📦 Building Extension Popup UI...');
  await build({
    plugins: [react()],
    base: './',
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      rollupOptions: {
        input: {
          popup: resolve('popup.html'),
        },
      },
    },
  });

  // 3. Build Background Service Worker
  console.log('⚙️ Building Background Service Worker...');
  await build({
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      lib: {
        entry: resolve('src/background/index.ts'),
        formats: ['es'],
        fileName: () => 'background.js',
      },
    },
  });

  // 4. Build Content Script (IIFE Bundle)
  console.log('🖥️ Building Content Script (Shadow DOM Shell)...');
  await build({
    plugins: [react()],
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      lib: {
        entry: resolve('src/content/index.tsx'),
        name: 'AuzaarProContent',
        formats: ['iife'],
        fileName: () => 'content.js',
      },
      rollupOptions: {
        output: {
          extend: true,
        },
      },
    },
  });

  // 5. Copy manifest.json and icons to dist
  console.log('📋 Copying Manifest and Assets...');
  fs.copyFileSync('public/manifest.json', 'dist/manifest.json');
  if (fs.existsSync('public/icons')) {
    fs.cpSync('public/icons', 'dist/icons', { recursive: true });
  }

  console.log('✅ Auzaar Pro build completed successfully in ./dist!');
}

buildExtension().catch((err) => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});
