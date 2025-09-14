#!/usr/bin/env python3
"""
GLORIA Quick Start Script
Sets up environment and starts the system
"""

import os
import sys
import subprocess
import time

def check_env_file():
    """Check if .env file exists"""
    env_path = os.path.join(os.path.dirname(__file__), 'backend', '.env')
    return os.path.exists(env_path)

def run_setup():
    """Run the environment setup"""
    print("🔧 Running environment setup...")
    try:
        result = subprocess.run([sys.executable, 'setup_env.py'], 
                              capture_output=True, text=True)
        if result.returncode == 0:
            print("✅ Environment setup completed")
            return True
        else:
            print(f"❌ Setup failed: {result.stderr}")
            return False
    except Exception as e:
        print(f"❌ Error running setup: {e}")
        return False

def start_backend():
    """Start the backend server"""
    print("🚀 Starting backend server...")
    try:
        backend_dir = os.path.join(os.path.dirname(__file__), 'backend')
        process = subprocess.Popen([sys.executable, '-m', 'backend.app'], 
                                 cwd=backend_dir,
                                 stdout=subprocess.PIPE, 
                                 stderr=subprocess.PIPE)
        
        # Wait a moment for server to start
        time.sleep(3)
        
        # Check if process is still running
        if process.poll() is None:
            print("✅ Backend server started on http://localhost:5000")
            return process
        else:
            stdout, stderr = process.communicate()
            print(f"❌ Backend failed to start: {stderr.decode()}")
            return None
            
    except Exception as e:
        print(f"❌ Error starting backend: {e}")
        return None

def start_frontend():
    """Start the frontend server"""
    print("🎨 Starting frontend server...")
    try:
        frontend_dir = os.path.join(os.path.dirname(__file__), 'frontend')
        
        # Check if node_modules exists
        node_modules = os.path.join(frontend_dir, 'node_modules')
        if not os.path.exists(node_modules):
            print("📦 Installing frontend dependencies...")
            install_result = subprocess.run(['npm', 'install'], 
                                          cwd=frontend_dir,
                                          capture_output=True, text=True)
            if install_result.returncode != 0:
                print(f"❌ Failed to install dependencies: {install_result.stderr}")
                return None
        
        process = subprocess.Popen(['npm', 'start'], 
                                 cwd=frontend_dir,
                                 stdout=subprocess.PIPE, 
                                 stderr=subprocess.PIPE)
        
        # Wait a moment for server to start
        time.sleep(5)
        
        # Check if process is still running
        if process.poll() is None:
            print("✅ Frontend server started on http://localhost:3000")
            return process
        else:
            stdout, stderr = process.communicate()
            print(f"❌ Frontend failed to start: {stderr.decode()}")
            return None
            
    except Exception as e:
        print(f"❌ Error starting frontend: {e}")
        return None

def run_system_test():
    """Run system test to verify everything works"""
    print("🧪 Running system test...")
    try:
        result = subprocess.run([sys.executable, 'test_system.py'], 
                              capture_output=True, text=True)
        print(result.stdout)
        if result.stderr:
            print(result.stderr)
        return result.returncode == 0
    except Exception as e:
        print(f"❌ Error running system test: {e}")
        return False

def main():
    """Main quick start function"""
    print("🚀 GLORIA Quick Start")
    print("=" * 30)
    
    # Check if .env exists
    if not check_env_file():
        print("📝 No .env file found. Running setup...")
        if not run_setup():
            print("❌ Setup failed. Please run setup_env.py manually.")
            return 1
    else:
        print("✅ .env file found")
    
    # Start backend
    backend_process = start_backend()
    if not backend_process:
        print("❌ Failed to start backend. Check your .env file and API keys.")
        return 1
    
    # Start frontend
    frontend_process = start_frontend()
    if not frontend_process:
        print("❌ Failed to start frontend. Check if Node.js is installed.")
        backend_process.terminate()
        return 1
    
    # Run system test
    print("\n⏳ Waiting for servers to fully start...")
    time.sleep(5)
    
    if run_system_test():
        print("\n🎉 GLORIA is running successfully!")
        print("\n📱 Access the application:")
        print("   Frontend: http://localhost:3000")
        print("   Backend API: http://localhost:5000")
        print("\n🛑 To stop the servers, press Ctrl+C")
        
        try:
            # Keep running until user stops
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n🛑 Stopping servers...")
            backend_process.terminate()
            frontend_process.terminate()
            print("✅ Servers stopped")
            return 0
    else:
        print("\n⚠️ System test failed. Check the logs above.")
        print("🛑 Stopping servers...")
        backend_process.terminate()
        frontend_process.terminate()
        return 1

if __name__ == "__main__":
    sys.exit(main())
