terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket         = "dadajuza-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-locks"
    encrypt        = true
    use_lockfile   = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Proyecto = "AP10"
      Alumno   = var.alumno
      Ambiente = var.ambiente
      ManagedBy = "Terraform"
    }
  }
}

locals {
  app_name = "dadajuza"
  tags = {
    Proyecto = "AP10"
    Alumno   = var.alumno
  }
}
