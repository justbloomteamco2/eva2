import { cache } from "react";
import { siteContentDefaults } from "../data/site-content-defaults";
import { mapPortfolioRow } from "./admin-utils";
import {
  clearSupabaseUnreachable,
  getSupabaseAdmin,
  isNetworkFetchError,
  isSupabaseRecentlyUnreachable,
  markSupabaseUnreachable
} from "./supabase-admin";

export function formatWhatsAppUrl(rawNumber, text = "Hi Bardapure Productions, I would like to discuss a project.") {
  const digits = String(rawNumber || "").replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const getPublicSiteContent = cache(async () => {
  if (isSupabaseRecentlyUnreachable()) return siteContentDefaults;

  try {
    const client = getSupabaseAdmin();
    const [settingsResult, portfolioResult] = await Promise.all([
      client
        .from("site_settings")
        .select("email,whatsapp,city,address,instagram,founder_instagram")
        .eq("id", "default")
        .maybeSingle(),
      client
        .from("portfolio_items")
        .select("id,slug,title,category,location,year,format,image_url,video_url,alt_text,instagram_url,enquiry_category,summary,challenge,execution,deliverables,sort_order,is_published")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(60)
    ]);

    if (
      (settingsResult.error && isNetworkFetchError(settingsResult.error)) ||
      (portfolioResult.error && isNetworkFetchError(portfolioResult.error))
    ) {
      markSupabaseUnreachable();
      return siteContentDefaults;
    }

    clearSupabaseUnreachable();

    const settingsData = settingsResult.error ? null : settingsResult.data;
    const mappedPortfolio = !portfolioResult.error && Array.isArray(portfolioResult.data)
      ? portfolioResult.data.map(mapPortfolioRow).filter(Boolean)
      : [];

    return {
      ...siteContentDefaults,
      portfolio: mappedPortfolio.length > 0 ? mappedPortfolio : siteContentDefaults.portfolio,
      site_settings: settingsData
        ? {
            ...siteContentDefaults.site_settings,
            email: settingsData.email || siteContentDefaults.site_settings.email,
            whatsapp: settingsData.whatsapp || siteContentDefaults.site_settings.whatsapp,
            city: settingsData.city || siteContentDefaults.site_settings.city,
            address: settingsData.address || siteContentDefaults.site_settings.address,
            instagram: settingsData.instagram || siteContentDefaults.site_settings.instagram,
            founderInstagram: settingsData.founder_instagram || siteContentDefaults.site_settings.founderInstagram
          }
        : siteContentDefaults.site_settings
    };
  } catch (error) {
    if (isNetworkFetchError(error)) markSupabaseUnreachable();
    return siteContentDefaults;
  }
});
