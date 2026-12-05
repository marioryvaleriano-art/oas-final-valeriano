variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "us-east-1"
}

variable "alumno" {
  description = "Nombre del alumno (formato: apellido-nombre)"
  type        = string
  validation {
    condition     = can(regex("^[a-z]+-[a-z]+$", var.alumno))
    error_message = "El alumno debe estar en formato apellido-nombre (ej: garcia-juan)."
  }
}

variable "ambiente" {
  description = "Ambiente de deployment"
  type        = string
  default     = "produccion"
  validation {
    condition     = contains(["desarrollo", "staging", "produccion"], var.ambiente)
    error_message = "Ambiente debe ser: desarrollo, staging o produccion."
  }
}

variable "db_instance_class" {
  description = "Clase de instancia RDS"
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage" {
  description = "Almacenamiento asignado a RDS en GB"
  type        = number
  default     = 20
}

variable "db_storage_type" {
  description = "Tipo de almacenamiento"
  type        = string
  default     = "gp3"
}

variable "eks_node_count" {
  description = "Cantidad de nodos en el cluster EKS"
  type        = number
  default     = 2
}

variable "eks_node_instance_type" {
  description = "Tipo de instancia para nodos EKS"
  type        = string
  default     = "t3.medium"
}
