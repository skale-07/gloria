#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Required component files
const requiredFiles = [
  'src/components/Auth/FirebaseAuthComponent.tsx',
  'src/components/PatientDashboard/FirebasePatientDashboard.tsx', 
  'src/components/CaregiverDashboard/FirebaseCaregiverDashboard.tsx',
  'src/components/FirebaseReadinessBanner.jsx',
  'src/lib/firebase.ts',
  'src/utils/uid.js'
];

// Required Firebase environment variables
const requiredEnvVars = [
  'REACT_APP_FIREBASE_API_KEY',
  'REACT_APP_FIREBASE_AUTH_DOMAIN', 
  'REACT_APP_FIREBASE_PROJECT_ID',
  'REACT_APP_FIREBASE_STORAGE_BUCKET',
  'REACT_APP_FIREBASE_MESSAGING_SENDER_ID',
  'REACT_APP_FIREBASE_APP_ID'
];

// Alternative Vite env vars
const viteEnvVars = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID', 
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID'
];

function checkRequiredFiles() {
  console.log('🔍 Checking required component files...');
  
  const projectRoot = join(__dirname, '..');
  let allFilesExist = true;
  
  for (const file of requiredFiles) {
    const filePath = join(projectRoot, file);
    if (!existsSync(filePath)) {
      console.error(`❌ Missing required file: ${file}`);
      allFilesExist = false;
    } else {
      console.log(`✅ Found: ${file}`);
    }
  }
  
  return allFilesExist;
}

function checkEnvironmentVariables() {
  console.log('🔍 Checking Firebase environment variables...');
  
  // Check for .env file
  const projectRoot = join(__dirname, '..');
  const envFile = join(projectRoot, '.env');
  const envTemplate = join(projectRoot, 'env_template.txt');
  
  if (!existsSync(envFile)) {
    console.error('❌ No .env file found');
    if (existsSync(envTemplate)) {
      console.log('💡 Copy env_template.txt to .env and fill in your Firebase values');
    }
    return false;
  }
  
  console.log('✅ Found .env file');
  
  // Read .env file
  let envContent = '';
  try {
    envContent = readFileSync(envFile, 'utf8');
  } catch (error) {
    console.error('❌ Error reading .env file:', error.message);
    return false;
  }
  
  // Check for React App env vars
  let reactVarsFound = 0;
  for (const envVar of requiredEnvVars) {
    if (envContent.includes(envVar)) {
      console.log(`✅ Found: ${envVar}`);
      reactVarsFound++;
    } else {
      console.log(`⚠️  Missing: ${envVar}`);
    }
  }
  
  // Check for Vite env vars as alternative
  let viteVarsFound = 0;
  for (const envVar of viteEnvVars) {
    if (envContent.includes(envVar)) {
      console.log(`✅ Found: ${envVar}`);
      viteVarsFound++;
    }
  }
  
  // Need either all React vars OR all Vite vars
  const hasReactVars = reactVarsFound === requiredEnvVars.length;
  const hasViteVars = viteVarsFound === viteEnvVars.length;
  
  if (!hasReactVars && !hasViteVars) {
    console.error('❌ Missing Firebase environment variables');
    console.error('   Need either all REACT_APP_* or all VITE_* variables');
    return false;
  }
  
  console.log(`✅ Environment variables check passed (${hasReactVars ? 'React' : 'Vite'} format)`);
  return true;
}

function main() {
  console.log('🚀 Gloria Preflight Check');
  console.log('========================');
  
  const filesOk = checkRequiredFiles();
  const envOk = checkEnvironmentVariables();
  
  console.log('\n📋 Summary:');
  console.log(`   Files: ${filesOk ? '✅' : '❌'}`);
  console.log(`   Environment: ${envOk ? '✅' : '❌'}`);
  
  if (filesOk && envOk) {
    console.log('\n🎉 Preflight check passed! Ready to start Gloria.');
    process.exit(0);
  } else {
    console.log('\n💥 Preflight check failed. Please fix the issues above.');
    process.exit(1);
  }
}

main();
