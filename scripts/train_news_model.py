"""Train the NewsRankAI classifier and export it for the in-browser demo.

Same recipe as the project's web app: TF-IDF (English stop words, 5000 features)
followed by logistic regression, on the AG News dataset.

    python3 scripts/train_news_model.py /path/to/folder/with/train.csv-and-test.csv
"""
import json
import sys
from pathlib import Path

import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score

LABELS = ["World", "Sports", "Business", "Sci/Tech"]  # AG News classes 1-4
ROOT = Path(__file__).resolve().parent.parent

data = Path(sys.argv[1]).expanduser()
train, test = (pd.read_csv(data / name) for name in ("train.csv", "test.csv"))
for frame in (train, test):
    frame["text"] = frame["Title"] + " " + frame["Description"]

vectorizer = TfidfVectorizer(stop_words="english", max_features=5000)
X_train = vectorizer.fit_transform(train["text"])
model = LogisticRegression(max_iter=1000).fit(X_train, train["Class Index"])

predicted = model.predict(vectorizer.transform(test["text"]))
accuracy = accuracy_score(test["Class Index"], predicted)
macro_f1 = f1_score(test["Class Index"], predicted, average="macro")

words = vectorizer.get_feature_names_out()
export = {
    "labels": LABELS,
    "trainSize": len(train),
    "testSize": len(test),
    "accuracy": round(float(accuracy), 4),
    "macroF1": round(float(macro_f1), 4),
    "words": words.tolist(),
    "idf": [round(float(v), 4) for v in vectorizer.idf_],
    "intercept": [round(float(v), 4) for v in model.intercept_],
    "weights": [[round(float(v), 4) for v in row] for row in model.coef_],
}
out = ROOT / "assets" / "news-model.json"
out.write_text(json.dumps(export, separators=(",", ":")))

print(f"scikit-learn {sklearn.__version__}")
print(f"train {len(train)}  test {len(test)}  accuracy {accuracy:.4f}  macro-F1 {macro_f1:.4f}")
print(f"wrote {out.name}: {out.stat().st_size / 1024:.0f} KB")
