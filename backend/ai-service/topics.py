from bertopic import BERTopic
from sklearn.feature_extraction.text import CountVectorizer

# Initialize BERTopic model
# Using a small embedding model for speed in this demo environment
topic_model = BERTopic(embedding_model="all-MiniLM-L6-v2", vectorizer_model=CountVectorizer(stop_words="english"))

def get_topics(texts: list) -> list:
    """
    Extracts topics from a list of texts.
    Returns a list of topic info.
    """
    if not texts:
        return []
    
    # Fit the model on the provided texts (in a real scenario, you'd load a pre-trained model)
    # For single email analysis, this might be overkill or require a pre-loaded model.
    # Here we'll just try to fit on the single text which is not ideal but serves as a placeholder.
    # Ideally, we should fit on a corpus.
    
    try:
        topics, probs = topic_model.fit_transform(texts)
        topic_info = topic_model.get_topic_info()
        return topic_info.to_dict(orient="records")
    except Exception as e:
        print(f"Topic modeling error: {e}")
        return []

def get_topic_single(text: str) -> dict:
    # This is a stub. BERTopic needs multiple documents to find topics effectively.
    # For a single document, we might return keywords or zero-shot classification if using LLM.
    return {"topic": "Unknown", "confidence": 0.0}
