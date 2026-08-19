"""
SIG-Hospital - Extracción de conocimiento
============================================
Implementa las técnicas vistas en:

  Unidad III - Análisis supervisado (regresión y clasificación)
  Unidad IV  - Análisis no supervisado (clustering, PCA)

Todas las funciones reciben datos ya cargados desde SQLite (vía pandas)
y regresan diccionarios listos para responder como JSON.
"""
import base64
import io

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    silhouette_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier


# ------------------------------------------------------------------
# Utilidades
# ------------------------------------------------------------------
def _fig_to_base64():
    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight", dpi=110)
    buf.seek(0)
    img = base64.b64encode(buf.read()).decode("utf-8")
    plt.close()
    return img


def metricas_regresion(y_true, y_pred):
    return {
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "mse": float(mean_squared_error(y_true, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "r2": float(r2_score(y_true, y_pred)),
    }


def metricas_clasificacion(y_true, y_pred):
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, average="weighted", zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, average="weighted", zero_division=0)),
        "f1_score": float(f1_score(y_true, y_pred, average="weighted", zero_division=0)),
    }


# ------------------------------------------------------------------
# UNIDAD III - ANÁLISIS SUPERVISADO
# ------------------------------------------------------------------
def regresion_costo_hospitalizacion(df_hosp: pd.DataFrame, algoritmo="lineal"):
    """
    Predice el costo total de una hospitalización a partir de:
    edad del paciente, días de estancia y costo diario del área.
    """
    df = df_hosp.dropna(subset=["dias_estancia", "costo_diario", "edad"]).copy()
    if len(df) < 8:
        return {"error": "No hay suficientes hospitalizaciones para entrenar el modelo"}

    df["costo_total"] = df["dias_estancia"] * df["costo_diario"]
    X = df[["edad", "dias_estancia", "costo_diario"]].values
    y = df["costo_total"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

    if algoritmo == "random_forest":
        model = RandomForestRegressor(n_estimators=150, random_state=42)
    else:
        model = LinearRegression()

    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    coef = (
        model.coef_.tolist()
        if hasattr(model, "coef_")
        else model.feature_importances_.tolist()
    )

    return {
        "modelo": "Regresión Lineal" if algoritmo == "lineal" else "Random Forest Regressor",
        "features": ["edad", "dias_estancia", "costo_diario"],
        "coeficientes_o_importancias": coef,
        "n_muestras_entrenamiento": len(X_train),
        "n_muestras_prueba": len(X_test),
        **metricas_regresion(y_test, y_pred),
    }


def clasificacion_gravedad(df_diag: pd.DataFrame, algoritmo="random_forest"):
    """
    Clasifica la gravedad de un diagnóstico (Leve/Moderada/Grave)
    a partir de variables del paciente y del contexto de atención.
    """
    df = df_diag.dropna(subset=["gravedad", "edad", "num_consultas_previas"]).copy()
    if len(df) < 10 or df["gravedad"].nunique() < 2:
        return {"error": "No hay suficientes datos para entrenar el clasificador"}

    le_genero = LabelEncoder()
    df["genero_enc"] = le_genero.fit_transform(df["genero"].astype(str))

    X = df[["edad", "genero_enc", "num_consultas_previas"]].values
    y = df["gravedad"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    if algoritmo == "decision_tree":
        model = DecisionTreeClassifier(random_state=42, max_depth=6)
    elif algoritmo == "svm":
        model = SVC(probability=True)
    else:
        model = RandomForestClassifier(n_estimators=150, random_state=42)

    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    labels = sorted(df["gravedad"].unique().tolist())
    cm = confusion_matrix(y_test, y_pred, labels=labels).tolist()

    return {
        "algoritmo": algoritmo,
        "clases": labels,
        "matriz_confusion": cm,
        "n_muestras": len(df),
        **metricas_clasificacion(y_test, y_pred),
    }


# ------------------------------------------------------------------
# UNIDAD IV - ANÁLISIS NO SUPERVISADO
# ------------------------------------------------------------------
def segmentacion_pacientes(df_pac: pd.DataFrame):
    """
    K-Means + método del codo + índice de silueta + PCA
    para segmentar pacientes según su comportamiento de consumo
    de servicios hospitalarios (frecuencia, gasto, edad).
    """
    df = df_pac.dropna(subset=["edad", "num_citas", "gasto_total"]).copy()
    if len(df) < 10:
        return {"error": "No hay suficientes pacientes para el análisis de clusters"}

    features = ["edad", "num_citas", "gasto_total"]
    X = df[features].values
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    pca = PCA(n_components=2)
    X_pca = pca.fit_transform(X_scaled)

    k_max = min(9, max(3, len(df) // 5))
    k_range = list(range(2, k_max + 1))
    wcss, sil_scores = [], []
    for k in k_range:
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(X_scaled)
        wcss.append(float(km.inertia_))
        sil_scores.append(float(silhouette_score(X_scaled, labels)) if len(set(labels)) > 1 else 0.0)

    best_k = k_range[int(np.argmax(sil_scores))]
    km_final = KMeans(n_clusters=best_k, random_state=42, n_init=10)
    clusters = km_final.fit_predict(X_scaled)
    df["cluster"] = clusters

    # ---- gráfico Elbow + Silhouette + PCA ----
    fig, axes = plt.subplots(1, 3, figsize=(16, 4.5))
    axes[0].plot(k_range, wcss, "o-", color="#2563eb")
    axes[0].set_title("Método del Codo (WCSS)")
    axes[0].set_xlabel("k")
    axes[0].set_ylabel("WCSS")
    axes[0].grid(alpha=0.3)

    axes[1].plot(k_range, sil_scores, "o-", color="#16a34a")
    axes[1].set_title("Índice de Silueta")
    axes[1].set_xlabel("k")
    axes[1].set_ylabel("Silhouette Score")
    axes[1].grid(alpha=0.3)

    sc = axes[2].scatter(X_pca[:, 0], X_pca[:, 1], c=clusters, cmap="viridis", alpha=0.85)
    axes[2].set_title(f"PCA + K-Means (k={best_k})")
    axes[2].set_xlabel("PC1")
    axes[2].set_ylabel("PC2")
    plt.colorbar(sc, ax=axes[2], label="Cluster")
    plt.tight_layout()
    grafico_b64 = _fig_to_base64()

    stats = df.groupby("cluster")[features].mean().round(2).reset_index().to_dict(orient="records")
    distribucion = df["cluster"].value_counts().sort_index().to_dict()

    # Etiqueta descriptiva por cluster (heurística simple según gasto/frecuencia)
    etiquetas = {}
    gasto_medio_global = df["gasto_total"].mean()
    citas_medias_global = df["num_citas"].mean()
    for row in stats:
        c = row["cluster"]
        if row["gasto_total"] >= gasto_medio_global and row["num_citas"] >= citas_medias_global:
            etiquetas[c] = "Pacientes de alta demanda / alto gasto"
        elif row["gasto_total"] >= gasto_medio_global:
            etiquetas[c] = "Pacientes de gasto elevado ocasional"
        elif row["num_citas"] >= citas_medias_global:
            etiquetas[c] = "Pacientes frecuentes de bajo costo"
        else:
            etiquetas[c] = "Pacientes ocasionales / bajo consumo"

    return {
        "n_muestras": len(df),
        "best_k": int(best_k),
        "k_range": k_range,
        "wcss": wcss,
        "silhouette_scores": sil_scores,
        "cluster_distribution": {int(k): int(v) for k, v in distribucion.items()},
        "cluster_stats": stats,
        "cluster_labels": etiquetas,
        "pca_variance_ratio": [float(v) for v in pca.explained_variance_ratio_],
        "grafico_png_base64": grafico_b64,
    }
