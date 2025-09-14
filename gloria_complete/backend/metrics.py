"""
Metrics calculation for Gloria evaluation.
"""
import numpy as np
from typing import List, Dict, Any
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

def calculate_precision_at_k(results: List[Dict], k: int) -> float:
    """Calculate Precision@K."""
    if not results:
        return 0.0
    
    precisions = []
    for result in results:
        retrieved_ids = [r['id'] for r in result['results'][:k]]
        ground_truth_id = result['ground_truth_id']
        
        if ground_truth_id in retrieved_ids:
            precision = 1.0 / len(retrieved_ids)
        else:
            precision = 0.0
        
        precisions.append(precision)
    
    return np.mean(precisions)

def calculate_recall_at_k(results: List[Dict], k: int) -> float:
    """Calculate Recall@K."""
    if not results:
        return 0.0
    
    recalls = []
    for result in results:
        retrieved_ids = [r['id'] for r in result['results'][:k]]
        ground_truth_id = result['ground_truth_id']
        
        if ground_truth_id in retrieved_ids:
            recall = 1.0
        else:
            recall = 0.0
        
        recalls.append(recall)
    
    return np.mean(recalls)

def calculate_mrr(results: List[Dict]) -> float:
    """Calculate Mean Reciprocal Rank."""
    if not results:
        return 0.0
    
    reciprocal_ranks = []
    for result in results:
        ground_truth_id = result['ground_truth_id']
        
        for i, retrieved in enumerate(result['results']):
            if retrieved['id'] == ground_truth_id:
                reciprocal_ranks.append(1.0 / (i + 1))
                break
        else:
            reciprocal_ranks.append(0.0)
    
    return np.mean(reciprocal_ranks)

def calculate_ndcg_at_k(results: List[Dict], k: int) -> float:
    """Calculate nDCG@K."""
    if not results:
        return 0.0
    
    ndcgs = []
    for result in results:
        retrieved = result['results'][:k]
        ground_truth_id = result['ground_truth_id']
        
        # Calculate DCG
        dcg = 0.0
        for i, retrieved_item in enumerate(retrieved):
            if retrieved_item['id'] == ground_truth_id:
                dcg += 1.0 / np.log2(i + 2)  # i+2 because log2(1) = 0
        
        # Calculate IDCG (ideal DCG)
        idcg = 1.0 / np.log2(2)  # Perfect ranking has relevant item at position 1
        
        # Calculate nDCG
        ndcg = dcg / idcg if idcg > 0 else 0.0
        ndcgs.append(ndcg)
    
    return np.mean(ndcgs)

def calculate_retrieval_metrics(results: List[Dict], k: int) -> Dict[str, float]:
    """Calculate all retrieval metrics for a given k."""
    return {
        "precision": calculate_precision_at_k(results, k),
        "recall": calculate_recall_at_k(results, k),
        "mrr": calculate_mrr(results),
        "ndcg": calculate_ndcg_at_k(results, k)
    }

def calculate_emotion_metrics(predictions: List[str], true_labels: List[str]) -> Dict[str, float]:
    """Calculate emotion classification metrics."""
    # Filter out invalid predictions
    valid_pairs = [(pred, true) for pred, true in zip(predictions, true_labels) 
                   if pred and true]
    
    if not valid_pairs:
        return {"accuracy": 0.0, "f1_macro": 0.0}
    
    pred_clean, true_clean = zip(*valid_pairs)
    
    accuracy = accuracy_score(true_clean, pred_clean)
    f1_macro = f1_score(true_clean, pred_clean, average='macro', zero_division=0)
    
    return {
        "accuracy": accuracy,
        "f1_macro": f1_macro
    }

def calculate_theme_metrics(predictions: List[List[str]], true_labels: List[List[str]]) -> Dict[str, float]:
    """Calculate theme classification metrics (multi-label)."""
    # Flatten predictions and true labels for micro-averaged F1
    all_predicted = set()
    all_true = set()
    
    for pred, true in zip(predictions, true_labels):
        all_predicted.update(pred)
        all_true.update(true)
    
    if not all_true:
        return {"f1_micro": 0.0}
    
    # Calculate micro-averaged F1
    true_positives = len(all_predicted & all_true)
    precision = true_positives / len(all_predicted) if all_predicted else 0.0
    recall = true_positives / len(all_true)
    
    f1_micro = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0
    
    return {
        "f1_micro": f1_micro
    }

def calculate_classification_metrics(
    emotion_predictions: List[str], 
    emotion_true: List[str],
    theme_predictions: List[List[str]], 
    theme_true: List[List[str]]
) -> Dict[str, float]:
    """Calculate all classification metrics."""
    emotion_metrics = calculate_emotion_metrics(emotion_predictions, emotion_true)
    theme_metrics = calculate_theme_metrics(theme_predictions, theme_true)
    
    return {
        "emotion_accuracy": emotion_metrics["accuracy"],
        "emotion_f1_macro": emotion_metrics["f1_macro"],
        "theme_f1_micro": theme_metrics["f1_micro"]
    }
