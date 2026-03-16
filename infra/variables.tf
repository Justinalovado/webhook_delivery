variable "project" {
  default = "webhook-delivery"
}

variable "region" {
  default = "us-east-1"
}

variable "db_username" {
  default   = "webhook"
  sensitive = true
}

variable "db_password" {
  sensitive = true
}

variable "api_key" {
  sensitive = true
}

variable "container_image" {
  description = "ECR image URI (e.g. 123456789.dkr.ecr.us-east-1.amazonaws.com/webhook-delivery:latest)"
}

variable "desired_count" {
  default = 1
}

variable "worker_concurrency" {
  default = 5
}

variable "cpu" {
  default = 256
}

variable "memory" {
  default = 512
}
