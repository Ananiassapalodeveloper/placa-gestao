// Textos da política de imagens (partilhados entre servidor e cliente).
export const POLICY_CHECKLIST = [
  "Nenhuma imagem mostra o nome do alojamento (placas, letreiros, toalhas, documentos)",
  "Nenhuma imagem mostra morada, número de porta, rua ou pontos de referência identificáveis",
  "Nenhuma imagem mostra contactos (telefone, WhatsApp, redes sociais, QR code)",
] as const;

export const REJECTION_PRESETS = [
  "Imagem mostra o nome do alojamento",
  "Imagem mostra a localização ou morada",
  "Imagem mostra contactos ou QR code",
  "Imagens de má qualidade ou que não representam o alojamento",
] as const;
