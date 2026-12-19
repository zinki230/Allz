export type ReceiptItem = {
  name: string;
  size: number;
  quantity: number;
  price: number;
};

export type Receipt = {
  id: string;
  customer: string;
  email: string;
  phone: string;
  city?: string;
  neighborhood?: string;
  items: ReceiptItem[];
  subtotal: number;
  fees: number;
  discount: number;
  total: number;
  payment: string;
  date: string;
};

function escapePdfText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function money(value: number): string {
  return `${value.toLocaleString('fr-FR')} FCFA`;
}

export function downloadReceiptPdf(receipt: Receipt): void {
  const lines: string[] = [];
  lines.push("ALLZ - RECU D'ACHAT");
  lines.push('');
  lines.push(`Commande : ${receipt.id}`);
  lines.push(`Date : ${receipt.date}`);
  lines.push(`Client : ${receipt.customer}`);
  lines.push(`E-mail : ${receipt.email}`);
  lines.push(`Telephone : ${receipt.phone}`);
  if (receipt.city) lines.push(`Ville : ${receipt.city}`);
  if (receipt.neighborhood) lines.push(`Quartier : ${receipt.neighborhood}`);
  lines.push(`Paiement : ${receipt.payment}`);
  lines.push('');
  lines.push('Articles :');
  receipt.items.forEach((item) => {
    lines.push(
      `- ${item.name} (pointure ${item.size}) x${item.quantity} = ${money(item.price * item.quantity)}`,
    );
  });
  lines.push('');
  lines.push(`Sous-total : ${money(receipt.subtotal)}`);
  lines.push(`Frais de livraison : ${money(receipt.fees)}`);
  lines.push(`Reduction : ${money(receipt.discount)}`);
  lines.push(`Total paye : ${money(receipt.total)}`);
  lines.push('');
  lines.push('Merci pour votre achat.');

  const content = lines
    .map((line, index) => `BT /F1 11 Tf 50 ${760 - index * 15} Td (${escapePdfText(line)}) Tj ET`)
    .join('\n');
  const stream = `q\n${content}\nQ`;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object) => {
    offsets.push(pdf.length);
    pdf += object;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  offsets.forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `recu-${receipt.id}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
