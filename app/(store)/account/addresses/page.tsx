import { createClient } from "@/engine/lib/supabase/server"
import { prisma } from "@/engine/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { AddressForm } from "@/engine/components/account/AddressForm"
import { deleteAddress, setDefaultAddress } from "@/engine/api/addresses"
import { DeleteAddressForm } from "@/engine/components/account/DeleteAddressForm"

export default async function AddressesPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) redirect("/login")

  const addresses = await prisma.address.findMany({
    where: { customerId: data.user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  })

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="flex items-center gap-3 mb-10">
        <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground">
          Account
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-sm text-foreground">
          Addresses
        </span>
      </div>

      <h1
        className="text-3xl text-foreground mb-8"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Saved Addresses
      </h1>

      {addresses.length > 0 && (
        <div className="space-y-3 mb-10">
          {addresses.map((address) => {
            const deleteWithId = deleteAddress.bind(null, address.id)
            const setDefaultWithId = setDefaultAddress.bind(null, address.id)
            return (
              <div
                key={address.id}
                className={`rounded-md bg-card border p-4 ${
                  address.isDefault
                    ? "border-primary"
                    : "border-border"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    {address.label && (
                      <p className="text-xs text-muted-foreground mb-1">
                        {address.label}
                        {address.isDefault && (
                          <span className="ml-2 text-foreground">· Default</span>
                        )}
                      </p>
                    )}
                    <p className="text-sm font-medium text-foreground">
                      {address.fullName}
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {address.addressLine1}
                      {address.addressLine2 && `, ${address.addressLine2}`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {address.city}, {address.district}, {address.province}
                    </p>
                    <p className="text-sm text-muted-foreground">{address.phone}</p>
                  </div>
                  <div className="flex flex-col gap-2 text-right">
                    {!address.isDefault && (
                      <form action={setDefaultWithId}>
                        <button
                          type="submit"
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Set Default
                        </button>
                      </form>
                    )}
                    <DeleteAddressForm deleteAction={deleteWithId} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="border border-border p-6 bg-card rounded-md">
        <h2
          className="text-lg text-foreground mb-5"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Add New Address
        </h2>
        <AddressForm />
      </div>
    </div>
  )
}