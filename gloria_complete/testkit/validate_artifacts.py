#!/usr/bin/env python3
"""
Validation script for gloria-complete artifacts.
Read-only checks for artifact integrity and system health.
"""

import os
import sys
import json
import importlib
from pathlib import Path
from typing import Dict, List, Tuple, Optional
import requests
import time

# Add the backend directory to Python path for imports
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

class ValidationReport:
    def __init__(self):
        self.results = {}
        self.errors = []
        self.warnings = []
    
    def add_result(self, check_name: str, status: str, details: str = ""):
        """Add a validation result: 'pass', 'warn', 'fail'"""
        self.results[check_name] = {
            'status': status,
            'details': details,
            'timestamp': time.strftime('%Y-%m-%d %H:%M:%S')
        }
    
    def add_error(self, error: str):
        self.errors.append(error)
    
    def add_warning(self, warning: str):
        self.warnings.append(warning)

def check_environment() -> Tuple[bool, Dict[str, bool]]:
    """Check environment variables and .env file"""
    env_vars = {
        'OPENAI_API_KEY': False,
        'VECTOR_DB_TYPE': False,
        'MEMO_API_KEY': False,
        'GOOGLE_API_KEY': False,
        'NEO4J_URI': False,
        'PINECONE_API_KEY': False
    }
    
    # Check if .env file exists
    env_file = Path(__file__).parent.parent / ".env"
    env_exists = env_file.exists()
    
    if env_exists:
        from dotenv import load_dotenv
        load_dotenv(env_file)
        
        for var in env_vars:
            env_vars[var] = os.getenv(var) is not None
    
    return env_exists, env_vars

def check_python_imports() -> List[str]:
    """Check if required Python modules can be imported"""
    modules_to_check = [
        'backend.app',
        'backend.config', 
        'backend.eval_pipeline',
        'backend.metrics',
        'backend.openai_client',
        'backend.prompts',
        'backend.seeders',
        'backend.synth_data',
        'backend.vector_store'
    ]
    
    failed_imports = []
    
    for module_name in modules_to_check:
        try:
            importlib.import_module(module_name)
        except Exception as e:
            failed_imports.append(f"{module_name}: {str(e)}")
    
    return failed_imports

def check_test_data_files() -> Dict[str, Dict]:
    """Check test data files in the root test_data directory"""
    test_data_dir = Path(__file__).parent.parent.parent / "test_data"
    results = {}
    
    expected_files = [
        'patients.jsonl',
        'caregivers.jsonl', 
        'memories.jsonl',
        'doctor_notes.jsonl',
        'faiss.index',
        'faiss_meta.json'
    ]
    
    for filename in expected_files:
        file_path = test_data_dir / filename
        file_info = {
            'exists': file_path.exists(),
            'size': 0,
            'record_count': 0,
            'valid_json': False
        }
        
        if file_path.exists():
            file_info['size'] = file_path.stat().st_size
            
            # For JSONL files, check record count and validity
            if filename.endswith('.jsonl'):
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        lines = f.readlines()
                        file_info['record_count'] = len(lines)
                        
                        # Check first few lines for valid JSON
                        valid_count = 0
                        for line in lines[:5]:  # Check first 5 lines
                            try:
                                json.loads(line.strip())
                                valid_count += 1
                            except json.JSONDecodeError:
                                break
                        
                        file_info['valid_json'] = valid_count > 0
                        
                except Exception as e:
                    file_info['error'] = str(e)
        
        results[filename] = file_info
    
    return results

def check_vector_artifacts() -> Dict[str, any]:
    """Check FAISS vector artifacts"""
    test_data_dir = Path(__file__).parent.parent.parent / "test_data"
    results = {
        'faiss_index_exists': False,
        'faiss_meta_exists': False,
        'vector_count_match': False,
        'metadata_valid': False
    }
    
    faiss_index = test_data_dir / "faiss.index"
    faiss_meta = test_data_dir / "faiss_meta.json"
    
    results['faiss_index_exists'] = faiss_index.exists()
    results['faiss_meta_exists'] = faiss_meta.exists()
    
    if results['faiss_index_exists'] and results['faiss_meta_exists']:
        try:
            # Try to load FAISS index
            import faiss
            index = faiss.read_index(str(faiss_index))
            vector_count = index.ntotal
            
            # Load metadata
            with open(faiss_meta, 'r') as f:
                metadata = json.load(f)
            
            results['metadata_valid'] = isinstance(metadata, dict)
            results['vector_count_match'] = vector_count == metadata.get('vector_count', -1)
            results['vector_count'] = vector_count
            results['metadata_vector_count'] = metadata.get('vector_count', -1)
            
        except Exception as e:
            results['error'] = str(e)
    
    return results

def check_flask_health() -> Dict[str, any]:
    """Check if Flask app is running and healthy"""
    results = {
        'port_open': False,
        'health_endpoint': False,
        'status_code': None,
        'response_time': None
    }
    
    try:
        start_time = time.time()
        response = requests.get('http://localhost:5000/health', timeout=5)
        end_time = time.time()
        
        results['port_open'] = True
        results['health_endpoint'] = response.status_code == 200
        results['status_code'] = response.status_code
        results['response_time'] = round((end_time - start_time) * 1000, 2)  # ms
        
    except requests.exceptions.ConnectionError:
        results['port_open'] = False
    except Exception as e:
        results['error'] = str(e)
    
    return results

def check_batch_scripts() -> Dict[str, Dict]:
    """Check Windows batch scripts in scripts directory"""
    scripts_dir = Path(__file__).parent.parent / "scripts"
    results = {}
    
    if not scripts_dir.exists():
        return {'error': 'scripts directory not found'}
    
    batch_files = list(scripts_dir.glob("*.bat"))
    
    for batch_file in batch_files:
        file_info = {
            'exists': True,
            'size': batch_file.stat().st_size,
            'has_echo_off': False,
            'has_setlocal': False,
            'has_error_handling': False,
            'uses_relative_paths': False
        }
        
        try:
            with open(batch_file, 'r', encoding='utf-8') as f:
                content = f.read()
                
                file_info['has_echo_off'] = '@echo off' in content
                file_info['has_setlocal'] = 'setlocal' in content.lower()
                file_info['has_error_handling'] = 'errorlevel' in content.lower()
                file_info['uses_relative_paths'] = '%~dp0' in content
                
        except Exception as e:
            file_info['error'] = str(e)
        
        results[batch_file.name] = file_info
    
    return results

def generate_report(report: ValidationReport) -> str:
    """Generate markdown validation report"""
    report_lines = [
        "# Gloria Complete Validation Report",
        f"Generated: {time.strftime('%Y-%m-%d %H:%M:%S')}",
        "",
        "## Summary",
        "",
        "| Check | Status | Details |",
        "|-------|--------|---------|"
    ]
    
    # Add summary table
    for check_name, result in report.results.items():
        status_emoji = "✅" if result['status'] == 'pass' else "⚠️" if result['status'] == 'warn' else "❌"
        report_lines.append(f"| {check_name} | {status_emoji} {result['status']} | {result['details']} |")
    
    report_lines.extend([
        "",
        "## Detailed Results",
        ""
    ])
    
    # Add detailed results
    for check_name, result in report.results.items():
        report_lines.extend([
            f"### {check_name}",
            f"**Status:** {result['status']}",
            f"**Details:** {result['details']}",
            f"**Timestamp:** {result['timestamp']}",
            ""
        ])
    
    # Add errors and warnings
    if report.errors:
        report_lines.extend([
            "## Errors",
            ""
        ])
        for error in report.errors:
            report_lines.append(f"- {error}")
        report_lines.append("")
    
    if report.warnings:
        report_lines.extend([
            "## Warnings", 
            ""
        ])
        for warning in report.warnings:
            report_lines.append(f"- {warning}")
        report_lines.append("")
    
    report_lines.extend([
        "## Next Steps",
        "",
        "1. Fix any ❌ failed checks",
        "2. Address ⚠️ warnings as needed", 
        "3. Run batch script self-test: `scripts/self_test.bat`",
        "4. Start services: `scripts/start_gloria.bat`",
        ""
    ])
    
    return "\n".join(report_lines)

def main():
    """Main validation function"""
    print("🔍 Starting Gloria Complete validation...")
    
    report = ValidationReport()
    
    # 1. Check environment
    print("📋 Checking environment...")
    env_exists, env_vars = check_environment()
    
    if not env_exists:
        report.add_result("Environment File", "fail", ".env file not found")
    else:
        missing_vars = [var for var, exists in env_vars.items() if not exists]
        if missing_vars:
            report.add_result("Environment Variables", "warn", f"Missing: {', '.join(missing_vars)}")
        else:
            report.add_result("Environment Variables", "pass", "All required variables present")
    
    # 2. Check Python imports
    print("🐍 Checking Python imports...")
    failed_imports = check_python_imports()
    if failed_imports:
        report.add_result("Python Imports", "fail", f"Failed imports: {'; '.join(failed_imports)}")
    else:
        report.add_result("Python Imports", "pass", "All modules import successfully")
    
    # 3. Check test data files
    print("📊 Checking test data files...")
    test_data_results = check_test_data_files()
    
    missing_files = [name for name, info in test_data_results.items() if not info['exists']]
    if missing_files:
        report.add_result("Test Data Files", "fail", f"Missing files: {', '.join(missing_files)}")
    else:
        invalid_json = [name for name, info in test_data_results.items() 
                       if name.endswith('.jsonl') and not info.get('valid_json', False)]
        if invalid_json:
            report.add_result("Test Data Files", "warn", f"Invalid JSONL: {', '.join(invalid_json)}")
        else:
            total_records = sum(info.get('record_count', 0) for info in test_data_results.values())
            report.add_result("Test Data Files", "pass", f"All files present, {total_records} total records")
    
    # 4. Check vector artifacts
    print("🔢 Checking vector artifacts...")
    vector_results = check_vector_artifacts()
    
    if not vector_results['faiss_index_exists'] or not vector_results['faiss_meta_exists']:
        report.add_result("Vector Artifacts", "warn", "FAISS artifacts not found")
    elif not vector_results.get('vector_count_match', False):
        report.add_result("Vector Artifacts", "fail", 
                         f"Vector count mismatch: {vector_results.get('vector_count', '?')} vs {vector_results.get('metadata_vector_count', '?')}")
    else:
        report.add_result("Vector Artifacts", "pass", f"FAISS index loaded, {vector_results.get('vector_count', 0)} vectors")
    
    # 5. Check Flask health
    print("🌐 Checking Flask health...")
    flask_results = check_flask_health()
    
    if not flask_results['port_open']:
        report.add_result("Flask Health", "warn", "Flask not running on port 5000")
    elif not flask_results['health_endpoint']:
        report.add_result("Flask Health", "fail", f"Health endpoint returned {flask_results['status_code']}")
    else:
        report.add_result("Flask Health", "pass", f"Health check OK ({flask_results['response_time']}ms)")
    
    # 6. Check batch scripts
    print("📜 Checking batch scripts...")
    batch_results = check_batch_scripts()
    
    if 'error' in batch_results:
        report.add_result("Batch Scripts", "fail", batch_results['error'])
    else:
        script_issues = []
        for script_name, info in batch_results.items():
            issues = []
            if not info.get('has_echo_off', False):
                issues.append("missing @echo off")
            if not info.get('has_setlocal', False):
                issues.append("missing setlocal")
            if not info.get('has_error_handling', False):
                issues.append("missing error handling")
            if not info.get('uses_relative_paths', False):
                issues.append("not using relative paths")
            
            if issues:
                script_issues.append(f"{script_name}: {', '.join(issues)}")
        
        if script_issues:
            report.add_result("Batch Scripts", "warn", f"Issues found: {'; '.join(script_issues)}")
        else:
            report.add_result("Batch Scripts", "pass", f"All {len(batch_results)} scripts look good")
    
    # Generate and save report
    print("📝 Generating report...")
    report_content = generate_report(report)
    
    report_path = Path(__file__).parent / "validation_report.md"
    with open(report_path, 'w', encoding='utf-8') as f:
        f.write(report_content)
    
    print(f"✅ Validation complete! Report saved to: {report_path}")
    
    # Print summary
    pass_count = sum(1 for r in report.results.values() if r['status'] == 'pass')
    warn_count = sum(1 for r in report.results.values() if r['status'] == 'warn')
    fail_count = sum(1 for r in report.results.values() if r['status'] == 'fail')
    
    print(f"\n📊 Summary: {pass_count} ✅ {warn_count} ⚠️ {fail_count} ❌")
    
    return fail_count == 0

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
