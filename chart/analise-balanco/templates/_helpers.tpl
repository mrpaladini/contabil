{{/* Nome curto do chart */}}
{{- define "analise-balanco.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* Nome completo dos recursos: release + chart */}}
{{- define "analise-balanco.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{- define "analise-balanco.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* Liga o Deployment aos pods e ao Service. Nao mude (o selector e imutavel) */}}
{{- define "analise-balanco.selectorLabels" -}}
app.kubernetes.io/name: {{ include "analise-balanco.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/* Labels que o PCAI usa para mostrar a app como Ready em Tools & Frameworks.
     Sem elas o status fica "Unknown". Vao em todos os recursos e nos pods. */}}
{{- define "hpe-ezua.labels" -}}
hpe-ezua/type: vendor-service
hpe-ezua/app: {{ .Chart.Name }}
{{- end }}

{{/* Labels comuns de todos os recursos do chart */}}
{{- define "analise-balanco.labels" -}}
helm.sh/chart: {{ include "analise-balanco.chart" . }}
{{ include "analise-balanco.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{ include "hpe-ezua.labels" . }}
{{- end }}
