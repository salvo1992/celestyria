import 'server-only';
import type { CatalogueProduct } from './content';
import { getProductBySlug } from './content';

export interface OptionCheck {
  product: CatalogueProduct | null;
  issues: Record<string, string[]>;
}

function norm(value: string): string {
  return value.trim().toLowerCase();
}

function inList(list: string[], value: string): boolean {
  return list.some((entry) => norm(entry) === norm(value));
}

/**
 * Server-side check of the options sent with a request. The URL is only a
 * suggestion: the catalogue decides what really exists. An empty option always
 * passes, because the client may have no preference.
 */
export async function checkProductOptions(input: {
  productSlug: string;
  color?: string;
  size?: string;
  fragrance?: string;
}): Promise<OptionCheck> {
  const product = await getProductBySlug(input.productSlug);
  if (!product) {
    return { product: null, issues: { productSlug: ['Questa creazione non è disponibile.'] } };
  }

  const issues: Record<string, string[]> = {};
  if (input.color && product.colors.length > 0 && !inList(product.colors, input.color)) {
    issues.color = ['Questo colore non è disponibile per questa creazione.'];
  }
  if (input.size && product.sizes.length > 0 && !inList(product.sizes, input.size)) {
    issues.size = ['Questa dimensione non è disponibile per questa creazione.'];
  }
  if (input.fragrance && product.fragrance.length > 0 && !inList(product.fragrance, input.fragrance)) {
    issues.fragrance = ['Questa profumazione non è disponibile per questa creazione.'];
  }
  // A creation that cannot be burned never accepts a fragrance chosen as one.
  if (input.fragrance && (product.decorativeOnly || !product.burnable) && product.fragrance.length === 0) {
    issues.fragrance = ['Questa creazione è solo decorativa: non ha profumazione.'];
  }

  return { product, issues };
}
