# NexBuy E-Commerce Website

# E-commerce Mongoose models

Install Mongoose, connect once during application startup, then import the models from this folder. MongoDB creates each collection automatically when its first document is saved.

## Relationships

- `Product.brand` references `Brand`.
- `Product.categories` references one or more `Category` documents.
- `Category.parent` and `Category.ancestors` reference `Category` for a category tree.
- `Review.product`, `Review.user`, and optional `Review.order` reference their source records.
- `Order.customer` references `User`; every order item references `Product` and optionally a product-embedded variant `_id`.

Order items deliberately include a snapshot of name, SKU, image, chosen attributes, and money values. This preserves historic orders even if products later change or are deleted.

Keep `Product.rating` as a denormalized summary. When a published review is created, updated, or removed, recalculate that product's published-review count and average in an application service (preferably in a transaction where appropriate).
