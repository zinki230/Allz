import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import PDFDocument from 'pdfkit';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PrismaService } from '../../database/prisma.service';

type InvoiceOrder = {
  id: string;
  orderNumber: string;
  currency: string;
  status: string;
  guestName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
  shippingAddress: unknown;
  actualSaleAmount: { toFixed(digits?: number): string } | null;
  createdAt: Date;
  customer: { fullName: string; email: string; phone: string | null } | null;
  items: Array<{
    productName: string;
    variantName: string;
    quantity: number;
    unitPrice: { toFixed(digits?: number): string };
    lineTotal: { toFixed(digits?: number): string };
  }>;
};

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  async createPdf(orderId: string): Promise<{ filename: string; bytes: Buffer }> {
    const order = await this.getOrder(orderId);
    if (order.status !== 'DELIVERED' || !order.actualSaleAmount)
      throw new NotFoundException('La facture est disponible après validation de la livraison.');
    const saleAmount = order.actualSaleAmount.toFixed(0);
    // Resolve from this module so the asset works whether Nest starts from the
    // monorepo root or pnpm's apps/backend workspace directory.
    const logoPath = resolve(__dirname, '../../../assets/allz-logo.png');
    let logo: Buffer | undefined;
    try {
      logo = await readFile(logoPath);
    } catch {
      this.logger.warn('Logo Allz absent; facture générée avec le nom de la boutique.');
    }
    const bytes = await new Promise<Buffer>((resolvePdf, reject) => {
      const document = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true });
      const chunks: Buffer[] = [];
      document.on('data', (chunk: Buffer) => chunks.push(chunk));
      document.on('error', reject);
      document.on('end', () => resolvePdf(Buffer.concat(chunks)));
      if (logo) document.image(logo, 48, 42, { fit: [112, 62] });
      else document.fontSize(28).fillColor('#f47700').font('Helvetica-Bold').text('Allz', 48, 48);
      document
        .font('Helvetica-Bold')
        .fontSize(21)
        .fillColor('#171717')
        .text('FACTURE', 330, 50, { align: 'right' });
      document
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#666')
        .text(`N° ${order.orderNumber}`, 330, 78, { align: 'right' });
      document.moveTo(48, 125).lineTo(547, 125).lineWidth(3).strokeColor('#f47700').stroke();
      document.font('Helvetica-Bold').fontSize(12).fillColor('#171717').text('CLIENT', 48, 150);
      document
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#444')
        .text(order.customer?.fullName ?? order.guestName ?? 'Client Allz', 48, 170)
        .text(order.customer?.email ?? order.guestEmail ?? '', 48, 187)
        .text(order.customer?.phone ?? order.guestPhone ?? '', 48, 204);
      const address =
        order.shippingAddress && typeof order.shippingAddress === 'object'
          ? (order.shippingAddress as Record<string, unknown>)
          : {};
      document.font('Helvetica-Bold').fontSize(12).fillColor('#171717').text('COMMANDE', 330, 150);
      document
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#444')
        .text(`Date : ${new Intl.DateTimeFormat('fr-FR').format(order.createdAt)}`, 330, 170)
        .text(`Ville : ${String(address.city ?? '—')}`, 330, 187)
        .text(`Quartier : ${String(address.neighborhood ?? '—')}`, 330, 204);
      let y = 256;
      document.rect(48, y, 499, 30).fill('#f47700');
      document
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#fff')
        .text('ARTICLE', 58, y + 10)
        .text('QTÉ', 355, y + 10, { width: 42, align: 'center' })
        .text('PRIX', 405, y + 10, { width: 68, align: 'right' })
        .text('TOTAL', 478, y + 10, { width: 60, align: 'right' });
      y += 42;
      for (const item of order.items) {
        if (y > 690) {
          document.addPage();
          y = 60;
        }
        document
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#171717')
          .text(item.productName, 58, y, { width: 275 });
        document
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#666')
          .text(item.variantName, 58, y + 14, { width: 275 });
        document
          .fontSize(10)
          .fillColor('#333')
          .text(String(item.quantity), 355, y + 4, { width: 42, align: 'center' })
          .text(`${item.unitPrice.toFixed(0)} XAF`, 405, y + 4, { width: 68, align: 'right' })
          .text(`${item.lineTotal.toFixed(0)} XAF`, 478, y + 4, { width: 60, align: 'right' });
        y += 42;
        document
          .moveTo(48, y - 4)
          .lineTo(547, y - 4)
          .lineWidth(0.5)
          .strokeColor('#e7e7e7')
          .stroke();
      }
      y += 16;
      document.roundedRect(322, y, 225, 52, 8).fill('#fff3e8');
      document
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#171717')
        .text('TOTAL PAYÉ', 338, y + 18);
      document
        .fontSize(14)
        .fillColor('#e86c00')
        .text(`${saleAmount} ${order.currency}`, 425, y + 17, { width: 108, align: 'right' });
      document
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#777')
        .text('Merci pour votre confiance. Allz — Marchez avec élégance.', 48, 770, {
          align: 'center',
          width: 499,
        });
      document.end();
    });
    return { filename: `facture-${order.orderNumber}.pdf`, bytes };
  }

  async sendToWhatsApp(orderId: string): Promise<'SENT' | 'NOT_CONFIGURED' | 'FAILED'> {
    const token = this.config.get<string>('WHATSAPP_ACCESS_TOKEN');
    const phoneNumberId = this.config.get<string>('WHATSAPP_PHONE_NUMBER_ID');
    if (!token || !phoneNumberId) return 'NOT_CONFIGURED';
    const order = await this.getOrder(orderId);
    const digits = (order.guestPhone ?? order.customer?.phone ?? '').replace(/\D/g, '');
    const recipient = digits.length === 9 ? `237${digits}` : digits;
    if (!recipient) return 'FAILED';
    const pdf = await this.createPdf(orderId);
    const version = this.config.get<string>('WHATSAPP_GRAPH_API_VERSION') ?? 'v27.0';
    try {
      const upload = new FormData();
      upload.append('messaging_product', 'whatsapp');
      upload.append('type', 'application/pdf');
      upload.append(
        'file',
        new Blob([new Uint8Array(pdf.bytes)], { type: 'application/pdf' }),
        pdf.filename,
      );
      const mediaResponse = await fetch(
        `https://graph.facebook.com/${version}/${phoneNumberId}/media`,
        {
          method: 'POST',
          headers: { authorization: `Bearer ${token}` },
          body: upload,
          signal: AbortSignal.timeout(20_000),
        },
      );
      if (!mediaResponse.ok)
        throw new Error(`WhatsApp media upload failed (${mediaResponse.status})`);
      const media = (await mediaResponse.json()) as { id: string };
      const template = this.config.get<string>('WHATSAPP_INVOICE_TEMPLATE');
      const payload = template
        ? {
            messaging_product: 'whatsapp',
            to: recipient,
            type: 'template',
            template: {
              name: template,
              language: {
                code: this.config.get<string>('WHATSAPP_INVOICE_TEMPLATE_LANGUAGE') ?? 'fr',
              },
              components: [
                {
                  type: 'header',
                  parameters: [
                    { type: 'document', document: { id: media.id, filename: pdf.filename } },
                  ],
                },
              ],
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: recipient,
            type: 'document',
            document: {
              id: media.id,
              filename: pdf.filename,
              caption: `Facture Allz — ${order.orderNumber}`,
            },
          };
      const messageResponse = await fetch(
        `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20_000),
        },
      );
      if (!messageResponse.ok)
        throw new Error(`WhatsApp message failed (${messageResponse.status})`);
      return 'SENT';
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : 'WhatsApp invoice send failed');
      return 'FAILED';
    }
  }

  private getOrder(orderId: string): Promise<InvoiceOrder> {
    return this.prisma.order
      .findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          currency: true,
          guestName: true,
          guestPhone: true,
          guestEmail: true,
          shippingAddress: true,
          actualSaleAmount: true,
          createdAt: true,
          customer: { select: { fullName: true, email: true, phone: true } },
          items: {
            select: {
              productName: true,
              variantName: true,
              quantity: true,
              unitPrice: true,
              lineTotal: true,
            },
          },
        },
      })
      .then((order) => {
        if (!order) throw new NotFoundException('Commande introuvable.');
        return order;
      });
  }
}
