import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCart } from '@/hooks/useCart'
import { formatCurrency } from '@/lib/utils'

export default function CartPage() {
  const { items, updateQuantity, removeItem, total, count } = useCart()

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <div className="container max-w-md">
          <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
          <h1 className="font-display text-3xl font-bold mb-3">Your Cart is Empty</h1>
          <p className="text-muted-foreground mb-6">Looks like you haven't added any delicacies yet.</p>
          <Button asChild><Link to="/products">Browse Products</Link></Button>
        </div>
      </div>
    )
  }

  return (
    <div className="py-16">
      <div className="container max-w-4xl">
        <h1 className="font-display text-3xl font-bold mb-8">Your Cart ({count} {count === 1 ? 'item' : 'items'})</h1>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map(item => (
              <div key={item.product.id} className="flex gap-4 p-4 rounded-xl bg-card border">
                <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center shrink-0">
                  <ShoppingBag className="h-8 w-8 text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold">{item.product.name}</h3>
                  <p className="text-sm text-muted-foreground">{item.product.unit}</p>
                  <p className="text-primary font-semibold mt-1">{formatCurrency(item.product.price)}</p>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button onClick={() => removeItem(item.product.id)} className="text-muted-foreground hover:text-destructive transition-smooth p-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="flex items-center gap-2 border rounded-lg">
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="p-1.5 hover:bg-secondary rounded-l-lg transition-smooth">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="p-1.5 hover:bg-secondary rounded-r-lg transition-smooth">
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-1">
            <div className="rounded-xl bg-card border p-6 sticky top-24">
              <h3 className="font-display text-lg font-bold mb-4">Order Summary</h3>
              <div className="space-y-2 mb-4">
                {items.map(item => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{item.product.name} × {item.quantity}</span>
                    <span>{formatCurrency(item.product.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(total)}</span>
              </div>
              <Button asChild className="w-full mt-4" size="lg">
                <Link to="/checkout">Proceed to Checkout</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
