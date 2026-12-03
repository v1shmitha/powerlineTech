"use client";

import { useState } from "react";
import {
  createVariant,
  updateVariant,
  deleteVariant,
} from "@/engine/api/products";
import { storeConfig } from "@/engine/lib/config";
import { attributeLabel, getVariantAttributes } from "@/lib/variants";

type Variant = {
  id: string;
  sku: string;
  stock: number;
  price: number;
  attributes: unknown;
};

// Columns/fields come from the active store config, e.g. Storage / RAM /
// Colour for electronics or Size / Colour for clothing.
const ATTRIBUTE_KEYS = storeConfig.variantAttributes;
const HAS_COLOUR = ATTRIBUTE_KEYS.includes("colour");
const CONDITIONS = storeConfig.conditions;

/**
 * Condition is a fixed list from the store config (validated on the server
 * too). A stored value that isn't in the list is shown but can't be
 * re-submitted, so saving forces a valid choice.
 */
function ConditionSelect({
  defaultValue,
  className,
}: {
  defaultValue?: string;
  className: string;
}) {
  const known = CONDITIONS.some((c) => c.value === defaultValue);
  return (
    <select
      name="attr_condition"
      required
      defaultValue={known ? defaultValue : defaultValue ? "" : CONDITIONS[0].value}
      className={className}
    >
      {defaultValue && !known && (
        <option value="" disabled>
          {defaultValue} (not allowed)
        </option>
      )}
      {CONDITIONS.map((c) => (
        <option key={c.value} value={c.value}>
          {c.label}
        </option>
      ))}
    </select>
  );
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat(storeConfig.locale, {
    style: "currency",
    currency: storeConfig.currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function VariantManager({
  productId,
  variants,
}: {
  productId: string;
  variants: Variant[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(formData: FormData) {
    const result = await createVariant(productId, formData);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(null);
    setShowForm(false);
  }

  return (
    <div className="mt-8 border-t pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Variants</h2>
        <button
          type="button"
          onClick={() => {
            setShowForm(!showForm);
            setError(null);
          }}
          className="text-sm font-medium underline"
        >
          {showForm ? "Cancel" : "+ Add Variant"}
        </button>
      </div>

      {showForm && (
        <form
          action={handleCreate}
          className="mt-4 grid grid-cols-2 gap-3 rounded-md border bg-muted p-4"
        >
          {ATTRIBUTE_KEYS.map((key) => (
            <div key={key} className="space-y-1">
              <label className="text-xs font-medium">
                {attributeLabel(key)}
              </label>
              {key === "condition" ? (
                <ConditionSelect className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
              ) : (
                <input
                  name={`attr_${key}`}
                  className="w-full rounded-md border px-3 py-2 text-sm"
                />
              )}
            </div>
          ))}
          {HAS_COLOUR && (
            <div className="space-y-1">
              <label className="text-xs font-medium">
                {attributeLabel("colour")} Hex
              </label>
              <input
                name="attr_colourHex"
                placeholder="#1a1a1a"
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-medium">SKU</label>
            <input
              name="sku"
              required
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Stock</label>
            <input
              name="stock"
              type="number"
              min={0}
              step={1}
              required
              defaultValue={0}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">
              Price ({storeConfig.currency})
            </label>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <p className="col-span-2 text-xs text-muted-foreground">
            Condition is required. Leave other attributes that don&apos;t apply to this product blank.
          </p>
          {error && (
            <p className="col-span-2 text-sm text-red-400">{error}</p>
          )}
          <div className="col-span-2">
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Add Variant
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">SKU</th>
              {ATTRIBUTE_KEYS.map((key) => (
                <th key={key} className="px-3 py-2 font-medium">
                  {attributeLabel(key)}
                </th>
              ))}
              <th className="px-3 py-2 font-medium">Stock</th>
              <th className="px-3 py-2 font-medium">Price</th>
              <th className="px-3 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {variants.map((variant) => (
              <VariantRow
                key={variant.id}
                variant={variant}
                productId={productId}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VariantRow({
  variant,
  productId,
}: {
  variant: Variant;
  productId: string;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attrs = getVariantAttributes(variant.attributes);

  const updateWithIds = updateVariant.bind(null, variant.id, productId);
  const deleteWithIds = deleteVariant.bind(null, variant.id, productId);
  const columnCount = ATTRIBUTE_KEYS.length + 4;

  if (editing) {
    return (
      <tr className="border-b">
        <td colSpan={columnCount} className="p-3">
          <form
            action={async (formData) => {
              const result = await updateWithIds(formData);
              if (result.error) {
                setError(result.error);
                return;
              }
              setError(null);
              setEditing(false);
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <EditField label="SKU">
              <input
                name="sku"
                required
                defaultValue={variant.sku}
                className="w-32 rounded-md border px-2 py-1 text-sm"
              />
            </EditField>
            {ATTRIBUTE_KEYS.map((key) => (
              <EditField key={key} label={attributeLabel(key)}>
                {key === "condition" ? (
                  <ConditionSelect
                    defaultValue={attrs.condition}
                    className="w-28 rounded-md border bg-background px-2 py-1 text-sm"
                  />
                ) : (
                  <input
                    name={`attr_${key}`}
                    defaultValue={attrs[key] ?? ""}
                    className="w-28 rounded-md border px-2 py-1 text-sm"
                  />
                )}
              </EditField>
            ))}
            {HAS_COLOUR && (
              <EditField label="Hex">
                <input
                  name="attr_colourHex"
                  defaultValue={attrs.colourHex ?? ""}
                  className="w-24 rounded-md border px-2 py-1 text-sm"
                />
              </EditField>
            )}
            <EditField label="Stock">
              <input
                name="stock"
                type="number"
                min={0}
                step={1}
                required
                defaultValue={variant.stock}
                className="w-20 rounded-md border px-2 py-1 text-sm"
              />
            </EditField>
            <EditField label="Price">
              <input
                name="price"
                type="number"
                min={0}
                step="0.01"
                required
                defaultValue={variant.price}
                className="w-28 rounded-md border px-2 py-1 text-sm"
              />
            </EditField>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError(null);
                }}
                className="rounded-md border px-2 py-1 text-xs font-medium"
              >
                Cancel
              </button>
            </div>
            {error && <p className="w-full text-sm text-red-400">{error}</p>}
          </form>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-b last:border-0">
      <td className="px-3 py-2">{variant.sku}</td>
      {ATTRIBUTE_KEYS.map((key) => (
        <td key={key} className="px-3 py-2">
          {key === "colour" ? (
            <span className="flex items-center gap-2">
              {attrs.colourHex && (
                <span
                  className="h-3 w-3 rounded-full border"
                  style={{ backgroundColor: attrs.colourHex }}
                />
              )}
              {attrs.colour ?? <span className="text-muted-foreground/70">—</span>}
            </span>
          ) : (
            attrs[key] ?? <span className="text-muted-foreground/70">—</span>
          )}
        </td>
      ))}
      <td className="px-3 py-2">
        {variant.stock === 0 ? (
          <span className="text-red-400">Out of stock</span>
        ) : (
          variant.stock
        )}
      </td>
      <td className="px-3 py-2">{formatPrice(variant.price)}</td>
      <td className="px-3 py-2 text-right">
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-medium underline"
          >
            Edit
          </button>
          <form
            action={deleteWithIds}
            onSubmit={(e) => {
              if (
                !confirm(
                  `Delete variant "${variant.sku}"? This cannot be undone.`,
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            <button
              type="submit"
              className="text-xs font-medium text-red-400 underline"
            >
              Delete
            </button>
          </form>
        </div>
      </td>
    </tr>
  );
}

function EditField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-0.5">
      <span className="text-[10px] font-medium uppercase text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
