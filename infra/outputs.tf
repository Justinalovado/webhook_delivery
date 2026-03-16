output "alb_dns" {
  value = aws_lb.main.dns_name
}

output "ecr_url" {
  value = aws_ecr_repository.main.repository_url
}

output "db_endpoint" {
  value     = aws_db_instance.main.endpoint
  sensitive = true
}
