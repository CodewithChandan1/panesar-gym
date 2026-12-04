import fs from "fs/promises";
import path from "path";
import defaultTemplates from "@/config/whatsapp-templates.json";
import { connectDB } from "@/lib/db";
import { normalizeWhatsAppNumber } from "@/lib/constants";
import {
  WhatsAppFollowupLog,
  WhatsAppTemplateConfig,
  type WhatsAppTriggerType,
} from "@/models";

export interface TemplateItem {
  triggerType: WhatsAppTriggerType;
  label: string;
  metaTemplateName: string;
  languageCode: string;
  enabled: boolean;
  body: string;
}

const TEMPLATE_FILE_PATH = path.join(
  process.cwd(),
  "src",
  "config",
  "whatsapp-templates.json"
);

export function isCloudApiConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_CLOUD_API_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID
  );
}

export async function getWhatsAppTemplates(): Promise<TemplateItem[]> {
  try {
    await connectDB();
    const docs = await WhatsAppTemplateConfig.find().lean();
    if (docs.length > 0) {
      return docs.map((d) => ({
        triggerType: d.triggerType as WhatsAppTriggerType,
        label: d.label,
        metaTemplateName: d.metaTemplateName,
        languageCode: d.languageCode || "en",
        enabled: d.enabled,
        body: d.body,
      }));
    }
  } catch {
    // Fallback to JSON config file
  }
  return defaultTemplates.templates as TemplateItem[];
}

export async function saveWhatsAppTemplates(
  templates: TemplateItem[]
): Promise<TemplateItem[]> {
  await connectDB();
  for (const tpl of templates) {
    await WhatsAppTemplateConfig.findOneAndUpdate(
      { triggerType: tpl.triggerType },
      {
        $set: {
          label: tpl.label,
          metaTemplateName: tpl.metaTemplateName,
          languageCode: tpl.languageCode || "en",
          enabled: tpl.enabled,
          body: tpl.body,
        },
      },
      { upsert: true, new: true }
    );
  }
  try {
    await fs.writeFile(
      TEMPLATE_FILE_PATH,
      JSON.stringify({ templates }, null, 2),
      "utf-8"
    );
  } catch {
    // Non-fatal if filesystem is read-only in some environments
  }
  return templates;
}

export function renderTemplateText(
  templateBody: string,
  variables: Record<string, string | number>
): string {
  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = variables[key];
    return val !== undefined && val !== null ? String(val) : "";
  });
}

export interface SendWhatsAppFollowupParams {
  recipientName: string;
  whatsappNumber: string;
  memberId?: string;
  triggerType: WhatsAppTriggerType;
  variables: Record<string, string | number>;
  templateParams?: string[];
}

export async function sendWhatsAppFollowup(
  params: SendWhatsAppFollowupParams
): Promise<{
  ok: boolean;
  channel: "cloud_api" | "layer1_fallback";
  deliveryStatus: "sent" | "failed" | "skipped_unconfigured";
  messagePreview: string;
}> {
  await connectDB();
  const templates = await getWhatsAppTemplates();
  const tpl =
    templates.find((t) => t.triggerType === params.triggerType) ||
    (defaultTemplates.templates as TemplateItem[]).find(
      (t) => t.triggerType === params.triggerType
    );

  const messagePreview = tpl
    ? renderTemplateText(tpl.body, params.variables)
    : `Namaste ${params.recipientName} ji, Panesar Gym se reminder hai.`;
  const metaTemplateName = tpl?.metaTemplateName || params.triggerType;
  const normalizedPhone = normalizeWhatsAppNumber(params.whatsappNumber);

  if (!tpl?.enabled) {
    await WhatsAppFollowupLog.create({
      recipientName: params.recipientName,
      whatsappNumber: normalizedPhone || params.whatsappNumber,
      memberId: params.memberId || undefined,
      triggerType: params.triggerType,
      templateName: metaTemplateName,
      messagePreview,
      channel: "layer1_fallback",
      deliveryStatus: "skipped_unconfigured",
      errorMessage: "Template disabled by owner in settings",
    });
    return {
      ok: false,
      channel: "layer1_fallback",
      deliveryStatus: "skipped_unconfigured",
      messagePreview,
    };
  }

  if (!isCloudApiConfigured() || !normalizedPhone) {
    await WhatsAppFollowupLog.create({
      recipientName: params.recipientName,
      whatsappNumber: normalizedPhone || params.whatsappNumber,
      memberId: params.memberId || undefined,
      triggerType: params.triggerType,
      templateName: metaTemplateName,
      messagePreview,
      channel: "layer1_fallback",
      deliveryStatus: "skipped_unconfigured",
      errorMessage: !normalizedPhone
        ? "Missing valid WhatsApp number"
        : "WhatsApp Cloud API credentials not configured — Layer 1 wa.me active",
    });
    return {
      ok: false,
      channel: "layer1_fallback",
      deliveryStatus: "skipped_unconfigured",
      messagePreview,
    };
  }

  const token = process.env.WHATSAPP_CLOUD_API_TOKEN as string;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID as string;
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

  const bodyParams = (params.templateParams || Object.values(params.variables).map(String)).map(
    (text) => ({ type: "text", text })
  );

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: normalizedPhone,
        type: "template",
        template: {
          name: metaTemplateName,
          language: { code: tpl.languageCode || "en" },
          components:
            bodyParams.length > 0
              ? [{ type: "body", parameters: bodyParams }]
              : undefined,
        },
      }),
    });

    const data = (await res.json()) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      await WhatsAppFollowupLog.create({
        recipientName: params.recipientName,
        whatsappNumber: normalizedPhone,
        memberId: params.memberId || undefined,
        triggerType: params.triggerType,
        templateName: metaTemplateName,
        messagePreview,
        channel: "cloud_api",
        deliveryStatus: "failed",
        errorMessage: errMsg,
      });
      return {
        ok: false,
        channel: "cloud_api",
        deliveryStatus: "failed",
        messagePreview,
      };
    }

    await WhatsAppFollowupLog.create({
      recipientName: params.recipientName,
      whatsappNumber: normalizedPhone,
      memberId: params.memberId || undefined,
      triggerType: params.triggerType,
      templateName: metaTemplateName,
      messagePreview,
      channel: "cloud_api",
      deliveryStatus: "sent",
      providerMessageId: data?.messages?.[0]?.id,
    });

    return {
      ok: true,
      channel: "cloud_api",
      deliveryStatus: "sent",
      messagePreview,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Network error";
    await WhatsAppFollowupLog.create({
      recipientName: params.recipientName,
      whatsappNumber: normalizedPhone,
      memberId: params.memberId || undefined,
      triggerType: params.triggerType,
      templateName: metaTemplateName,
      messagePreview,
      channel: "cloud_api",
      deliveryStatus: "failed",
      errorMessage: errMsg,
    });
    return {
      ok: false,
      channel: "cloud_api",
      deliveryStatus: "failed",
      messagePreview,
    };
  }
}
