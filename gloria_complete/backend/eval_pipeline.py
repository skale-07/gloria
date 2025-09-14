"""
Evaluation pipeline for Gloria (retrieval and classification).
"""
import json
import logging
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from pathlib import Path
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix
from .config import TEST_DATA_DIR, OPENAI_API_KEY
from .vector_store import get_vector_store
from .openai_client import embed, chat
from .metrics import calculate_retrieval_metrics, calculate_classification_metrics

logger = logging.getLogger(__name__)

class EvaluationPipeline:
    """Evaluation pipeline for Gloria."""
    
    def __init__(self):
        self.vector_store = get_vector_store()
        self.memories = []
        self.patients = []
        
    def load_test_data(self, data_dir: str = TEST_DATA_DIR):
        """Load test data from JSONL files."""
        memories_file = Path(data_dir) / "memories.jsonl"
        patients_file = Path(data_dir) / "patients.jsonl"
        
        if not memories_file.exists():
            raise FileNotFoundError(f"Memories file not found: {memories_file}")
        
        # Load memories
        with open(memories_file, 'r', encoding='utf-8') as f:
            self.memories = [json.loads(line) for line in f if line.strip()]
        
        # Load patients if available
        if patients_file.exists():
            with open(patients_file, 'r', encoding='utf-8') as f:
                self.patients = [json.loads(line) for line in f if line.strip()]
        
        logger.info(f"Loaded {len(self.memories)} memories and {len(self.patients)} patients")
    
    def generate_queries(self, memory: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Generate query variants for a memory."""
        queries = []
        
        # Paraphrase query
        paraphrase_query = {
            "type": "paraphrase",
            "text": f"Tell me about {memory['title'].lower()}",
            "memory_id": memory['id'],
            "patient_id": memory['patient_id']
        }
        queries.append(paraphrase_query)
        
        # Attribute filter queries
        if memory.get('emotion'):
            emotion_query = {
                "type": "emotion_filter",
                "text": f"I'm feeling {memory['emotion']}",
                "memory_id": memory['id'],
                "patient_id": memory['patient_id'],
                "filter": {"emotion": memory['emotion']}
            }
            queries.append(emotion_query)
        
        if memory.get('themes'):
            theme_query = {
                "type": "theme_filter",
                "text": f"Tell me about {memory['themes'][0]}",
                "memory_id": memory['id'],
                "patient_id": memory['patient_id'],
                "filter": {"themes": memory['themes'][0]}
            }
            queries.append(theme_query)
        
        return queries
    
    def evaluate_retrieval(self, k_values: List[int] = [3, 5]) -> Dict[str, Any]:
        """Evaluate retrieval performance."""
        if not self.vector_store:
            logger.warning("No vector store configured. Skipping retrieval evaluation.")
            return {}
        
        all_queries = []
        all_results = []
        
        # Generate queries for each memory
        for memory in self.memories:
            queries = self.generate_queries(memory)
            all_queries.extend(queries)
        
        logger.info(f"Generated {len(all_queries)} queries for retrieval evaluation")
        
        # Run queries
        for query in all_queries:
            try:
                # Generate embedding for query
                embeddings = embed([query['text']])
                if not embeddings:
                    continue
                
                vector = embeddings[0]
                
                # Query vector store
                results = self.vector_store.query(
                    vector=vector,
                    top_k=max(k_values),
                    namespace=query['patient_id'],
                    filter=query.get('filter')
                )
                
                all_results.append({
                    "query": query,
                    "results": results,
                    "ground_truth_id": query['memory_id']
                })
                
            except Exception as e:
                # logger.warning(f"Skipping query due to API error: {e}")
                # # Create mock results for testing
                # mock_results = [{"id": f"mock_{i}", "score": 0.5, "metadata": {}} for i in range(max(k_values))]
                # all_results.append({
                #     "query": query,
                #     "results": mock_results,
                #     "ground_truth_id": query['memory_id']
                # })
                logger.error(f"Failed to process query: {e}")
        # Calculate metrics
        metrics = {}
        for k in k_values:
            k_metrics = calculate_retrieval_metrics(all_results, k)
            metrics[f"k_{k}"] = k_metrics
        
        return metrics
    
    def evaluate_classification(self) -> Dict[str, Any]:
        """Evaluate classification performance."""
        if not OPENAI_API_KEY:
            logger.warning("OPENAI_API_KEY not configured. Skipping classification evaluation.")
            return {}
        
        # Prepare data
        emotion_predictions = []
        emotion_true = []
        theme_predictions = []
        theme_true = []
        
        logger.info(f"Evaluating classification on {len(self.memories)} memories")
        
        for memory in self.memories:
            try:
                # Classify emotion
                emotion_prompt = f"""Classify the emotion in this text. Choose from: happy, sad, proud, angry, embarrassed, calm, anxious. Respond with only the emotion name.

Text: {memory['text']}"""
                
                emotion_pred = chat([{"role": "user", "content": emotion_prompt}])
                emotion_pred = emotion_pred.strip().lower()
                
                # Classify themes
                theme_prompt = f"""Extract themes from this text. Choose from: family, work, love, loss, achievement, struggle, faith, home. Respond with a comma-separated list of theme names.

Text: {memory['text']}"""
                
                theme_pred = chat([{"role": "user", "content": theme_prompt}])
                theme_pred = [t.strip().lower() for t in theme_pred.split(',')]
                
                # Store results
                emotion_predictions.append(emotion_pred)
                emotion_true.append(memory['emotion'])
                theme_predictions.append(theme_pred)
                theme_true.append(memory['themes'])
                
            except Exception as e:
                logger.error(f"Failed to classify memory {memory['id']}: {e}")
        
        # Calculate metrics
        metrics = calculate_classification_metrics(
            emotion_predictions, emotion_true,
            theme_predictions, theme_true
        )
        
        return metrics
    
    def run_evaluation(self, k_values: List[int] = [3, 5], include_classification: bool = True) -> Dict[str, Any]:
        """Run complete evaluation pipeline."""
        logger.info("Starting evaluation pipeline")
        
        results = {
            "config": {
                "k_values": k_values,
                "include_classification": include_classification,
                "num_memories": len(self.memories),
                "num_patients": len(self.patients)
            }
        }
        
        # Retrieval evaluation
        logger.info("Running retrieval evaluation")
        retrieval_metrics = self.evaluate_retrieval(k_values)
        results["retrieval"] = retrieval_metrics
        
        # Classification evaluation
        if include_classification:
            logger.info("Running classification evaluation")
            classification_metrics = self.evaluate_classification()
            results["classification"] = classification_metrics
        
        return results
    
    def save_report(self, results: Dict[str, Any], output_file: str = None) -> str:
        """Save evaluation report to markdown file."""
        output_file = output_file or f"{TEST_DATA_DIR}/report.md"
        
        report_lines = [
            "# Gloria Evaluation Report",
            "",
            f"**Generated:** {np.datetime64('now')}",
            "",
            "## Configuration",
            f"- K values: {results['config']['k_values']}",
            f"- Include classification: {results['config']['include_classification']}",
            f"- Number of memories: {results['config']['num_memories']}",
            f"- Number of patients: {results['config']['num_patients']}",
            "",
        ]
        
        # Retrieval metrics
        if "retrieval" in results:
            report_lines.extend([
                "## Retrieval Metrics",
                "",
                "| Metric | K=3 | K=5 |",
                "|--------|-----|-----|"
            ])
            
            for k in results['config']['k_values']:
                k_metrics = results["retrieval"][f"k_{k}"]
                report_lines.append(f"| Precision@{k} | {k_metrics['precision']:.3f} | {k_metrics['precision']:.3f} |")
                report_lines.append(f"| Recall@{k} | {k_metrics['recall']:.3f} | {k_metrics['recall']:.3f} |")
                report_lines.append(f"| MRR | {k_metrics['mrr']:.3f} | {k_metrics['mrr']:.3f} |")
                report_lines.append(f"| nDCG@{k} | {k_metrics['ndcg']:.3f} | {k_metrics['ndcg']:.3f} |")
        
        # Classification metrics
        if "classification" in results:
            report_lines.extend([
                "",
                "## Classification Metrics",
                "",
                f"- **Emotion Accuracy:** {results['classification']['emotion_accuracy']:.3f}",
                f"- **Emotion F1 (Macro):** {results['classification']['emotion_f1_macro']:.3f}",
                f"- **Theme F1 (Micro):** {results['classification']['theme_f1_micro']:.3f}",
                ""
            ])
        
        # Write report
        Path(output_file).parent.mkdir(exist_ok=True)
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(report_lines))
        
        logger.info(f"Report saved to: {output_file}")
        return output_file

def main():
    """CLI for evaluation pipeline."""
    import argparse
    
    parser = argparse.ArgumentParser(description='Run Gloria evaluation pipeline')
    parser.add_argument('--k', type=int, nargs='+', default=[3, 5], help='K values for evaluation')
    parser.add_argument('--no-llm', action='store_true', help='Skip LLM-based classification')
    parser.add_argument('--data-dir', default=TEST_DATA_DIR, help='Test data directory')
    parser.add_argument('--output', help='Output report file')
    
    args = parser.parse_args()
    
    # Initialize pipeline
    pipeline = EvaluationPipeline()
    
    # Load test data
    pipeline.load_test_data(args.data_dir)
    
    # Run evaluation
    results = pipeline.run_evaluation(
        k_values=args.k,
        include_classification=not args.no_llm
    )
    
    # Save report
    report_file = pipeline.save_report(results, args.output)
    
    # Print summary
    print("\nEvaluation Summary:")
    print(f"Report saved to: {report_file}")
    
    if "retrieval" in results:
        print("\nRetrieval Metrics:")
        for k in args.k:
            k_metrics = results["retrieval"][f"k_{k}"]
            print(f"  K={k}: Precision={k_metrics['precision']:.3f}, Recall={k_metrics['recall']:.3f}, MRR={k_metrics['mrr']:.3f}")
    
    if "classification" in results:
        print("\nClassification Metrics:")
        print(f"  Emotion Accuracy: {results['classification']['emotion_accuracy']:.3f}")
        print(f"  Theme F1 (Micro): {results['classification']['theme_f1_micro']:.3f}")

if __name__ == "__main__":
    main()
