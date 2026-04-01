"""
Database models for the Smart Billing & Stock Intelligence System.

Models:
    Product     - Inventory items with stock tracking
    Customer    - Client records with spend history
    Invoice     - Bills linking customers to purchased items
    InvoiceItem - Line items within an invoice (links invoice ↔ product)
"""
import uuid
from datetime import datetime, timezone
from database import db


def generate_uuid():
    """Generate a new UUID4 string for use as a primary key."""
    return str(uuid.uuid4())


class Product(db.Model):
    """Represents an inventory product with stock tracking."""
    __tablename__ = 'products'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    user_id = db.Column(db.String(128), index=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    barcode = db.Column(db.String(100), nullable=True, index=True)
    price = db.Column(db.Float, nullable=False)
    stock = db.Column(db.Integer, default=0, nullable=False)
    status = db.Column(db.String(20), default='in_stock')
    supplier = db.Column(db.String(100), nullable=True)  # Store identifying "Party" or "Ledger"
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def update_status(self):
        """Derive status from current stock level. Call after any stock change."""
        if self.stock <= 0:
            self.status = 'out_of_stock'
        elif self.stock <= 10:
            self.status = 'low_stock'
        else:
            self.status = 'in_stock'

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'barcode': self.barcode or '',
            'price': self.price,
            'stock': self.stock,
            'status': self.status,
            'supplier': self.supplier or '',
        }


class Customer(db.Model):
    """Represents a client with spend tracking and churn risk assessment."""
    __tablename__ = 'customers'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    user_id = db.Column(db.String(128), index=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    contact = db.Column(db.String(100), nullable=False)
    total_spend = db.Column(db.Float, default=0.0)
    last_order = db.Column(db.String(50))
    risk = db.Column(db.String(20), default='low')
    risk_reason = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'contact': self.contact,
            'spend': self.total_spend,
            'lastOrder': self.last_order,
            'risk': self.risk,
            'riskReason': self.risk_reason,
        }


class Invoice(db.Model):
    """Represents a bill/invoice issued to a customer."""
    __tablename__ = 'invoices'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    user_id = db.Column(db.String(128), index=True, nullable=False)
    customer_name = db.Column(db.String(100), nullable=False)
    total_amount = db.Column(db.Float, nullable=False, default=0.0)
    status = db.Column(db.String(20), default='pending')
    payment_method = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship to line items
    items = db.relationship('InvoiceItem', backref='invoice', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'customer_name': self.customer_name,
            'total_amount': self.total_amount,
            'status': self.status,
            'payment_method': self.payment_method,
            'created_at': self.created_at.isoformat(),
            'items': [item.to_dict() for item in self.items],
        }


class InvoiceItem(db.Model):
    """A single line item within an invoice, linking to a product."""
    __tablename__ = 'invoice_items'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    invoice_id = db.Column(db.String(36), db.ForeignKey('invoices.id'), nullable=False)
    product_id = db.Column(db.String(36), db.ForeignKey('products.id'), nullable=True)
    product_name = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Float, nullable=False)

    product = db.relationship('Product', lazy=True, foreign_keys=[product_id])

    def to_dict(self):
        return {
            'id': self.id,
            'product_id': self.product_id,
            'product_name': self.product_name,
            'quantity': self.quantity,
            'unit_price': self.unit_price,
            'line_total': self.quantity * self.unit_price,
        }

class StoreProfile(db.Model):
    """Represents the custom branding and settings for a tenant store."""
    __tablename__ = 'store_profiles'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    user_id = db.Column(db.String(128), index=True, nullable=False, unique=True)
    shop_name = db.Column(db.String(100), nullable=False, default="SmartBilling")
    address = db.Column(db.Text, nullable=True, default="123 Enterprise Avenue\nTech District")
    phone = db.Column(db.String(50), nullable=True)

    def to_dict(self):
        return {
            'shop_name': self.shop_name,
            'address': self.address,
            'phone': self.phone
        }
