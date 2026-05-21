# TP Docker & Kubernetes

Projet réalisé dans le cadre du TP individuel Docker & Kubernetes (3h).

## Structure du repo

```
tp-docker-k8s/
├── app/
│   ├── index.js          # Serveur Node.js Hello World
│   └── package.json
├── Dockerfile            # Image multi-stage (builder + runtime)
├── .dockerignore
└── k8s/
    ├── namespace.yaml
    ├── part1-pod/
    │   └── pod.yaml
    ├── part2-deployment/
    │   ├── deployment.yaml
    │   ├── service-clusterip.yaml
    │   └── service-nodeport.yaml
    └── part3-config/
        ├── configmap.yaml
        ├── secret.yaml
        ├── pvc.yaml
        └── pod-with-config.yaml
```

---

## Partie 1 — Docker

### 1.1 Builder l'image

```bash
# Depuis la racine du repo
docker build -t hello-world-app:1.0.0 .
```

### 1.2 Vérifier l'image

```bash
docker images | grep hello-world-app
# hello-world-app   1.0.0   <id>   ...
```

### 1.3 Lancer le conteneur

```bash
docker run -d \
  --name hello-world \
  -p 3000:3000 \
  hello-world-app:1.0.0
```

### 1.4 Vérifier que l'application répond

```bash
curl http://localhost:3000
# Hello World — env: development, port: 3000

curl http://localhost:3000/health
# {"status":"ok"}
```

### 1.5 Arrêter / supprimer le conteneur

```bash
docker stop hello-world && docker rm hello-world
```

---

## Partie 2 — Ressources Kubernetes

> Prérequis : avoir un cluster local (Minikube, Kind, k3s…).
> Avec Minikube, charger l'image locale avec :
> `minikube image load hello-world-app:1.0.0`

### 2.0 Créer le namespace

```bash
kubectl apply -f k8s/namespace.yaml
kubectl get namespace tp
```

### 2.1 Appliquer le ConfigMap et le Secret (requis par le Pod)

```bash
kubectl apply -f k8s/part3-config/configmap.yaml
kubectl apply -f k8s/part3-config/secret.yaml
```

### 2.2 Déployer le Pod

```bash
kubectl apply -f k8s/part1-pod/pod.yaml
kubectl get pod hello-world-pod -n tp
kubectl describe pod hello-world-pod -n tp
```

### 2.3 Créer le Deployment (2 réplicas)

```bash
kubectl apply -f k8s/part2-deployment/deployment.yaml
kubectl get deployment hello-world-deployment -n tp
kubectl get pods -n tp -l app=hello-world
```

### 2.4 Vérifier l'état des pods

```bash
kubectl get pods -n tp -o wide
kubectl describe pods -n tp -l app=hello-world
```

### 2.5 Scaling manuel → 3 réplicas

```bash
# Option A : commande kubectl scale
kubectl scale deployment hello-world-deployment --replicas=3 -n tp

# Option B : modifier le YAML puis re-appliquer
# Changer replicas: 2 → replicas: 3 dans deployment.yaml, puis :
# kubectl apply -f k8s/part2-deployment/deployment.yaml

# Vérification
kubectl get pods -n tp -l app=hello-world
# Doit afficher 3 pods Running
```

### 2.6 Service ClusterIP

```bash
kubectl apply -f k8s/part2-deployment/service-clusterip.yaml
kubectl get svc hello-world-clusterip -n tp

# Test depuis un pod temporaire dans le cluster
kubectl run test-curl --image=curlimages/curl -it --rm \
  --restart=Never -n tp \
  -- curl http://hello-world-clusterip/
```

### 2.7 Service NodePort

```bash
kubectl apply -f k8s/part2-deployment/service-nodeport.yaml
kubectl get svc hello-world-nodeport -n tp
# NodePort exposé sur le port 30080

# Récupérer l'IP du nœud
kubectl get nodes -o wide

# Avec Minikube :
minikube service hello-world-nodeport -n tp --url

# Test depuis l'extérieur du cluster
curl http://<NODE_IP>:30080
# Hello World — env: production, port: 3000
```

---

## Partie 3 — Configuration & Stockage

### 3.1 ConfigMap

```bash
kubectl apply -f k8s/part3-config/configmap.yaml
kubectl describe configmap app-config -n tp
```

Contient : `APP_PORT`, `APP_ENV`, `APP_LOG_LEVEL`, `APP_REGION`

### 3.2 Secret

```bash
kubectl apply -f k8s/part3-config/secret.yaml
kubectl describe secret app-secret -n tp
# Les valeurs sont masquées (base64)

# Décoder une valeur
kubectl get secret app-secret -n tp \
  -o jsonpath='{.data.DB_USERNAME}' | base64 -d
# admin
```

### 3.3 PersistentVolumeClaim

```bash
kubectl apply -f k8s/part3-config/pvc.yaml
kubectl get pvc app-data-pvc -n tp
# STATUS doit passer à Bound
```

### 3.4 Pod avec ConfigMap + Secret + PVC

```bash
kubectl apply -f k8s/part3-config/pod-with-config.yaml
kubectl get pod hello-world-full -n tp

# Vérifier les variables d'environnement injectées
kubectl exec hello-world-full -n tp -- env | grep -E "APP_|DB_"

# Vérifier le volume monté
kubectl exec hello-world-full -n tp -- ls /app/data
```

---

## État final du cluster

```bash
kubectl get all -A
```

> Capture d'écran ou sortie complète à joindre au livrable.

---

## Vérifications rapides (résumé)

| Commande | Objectif |
|---|---|
| `docker build -t hello-world-app:1.0.0 .` | Builder l'image |
| `docker run -d -p 3000:3000 hello-world-app:1.0.0` | Lancer le conteneur |
| `curl http://localhost:3000` | Tester l'app Docker |
| `kubectl get pods -n tp` | État des pods |
| `kubectl scale deployment ... --replicas=3` | Scaling manuel |
| `kubectl get svc -n tp` | Lister les services |
| `kubectl exec <pod> -- env \| grep APP_` | Vérifier les variables |
| `kubectl get pvc -n tp` | État du PVC |
| `kubectl get all -A` | État global du cluster |
