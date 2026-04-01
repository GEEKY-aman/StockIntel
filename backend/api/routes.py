"""
API Routes for the Smart Billing & Stock Intelligence System.

All endpoints return JSON. Errors return structured { "error": "message" } responses.

Endpoints:
    GET  /api/health              - Health check
    GET  /api/products            - List all products
    POST /api/products            - Create a product (validated)
    GET  /api/customers           - List all customers
    POST /api/customers           - Create a customer (validated)
    GET  /api/invoices            - List all invoices
    POST /api/invoices            - Create invoice with stock deduction
    GET  /api/dashboard/stats     - Aggregated dashboard statistics
    GET  /api/analytics/revenue   - Monthly revenue data for charts
    GET  /api/analytics/stock     - Per-product stock levels for charts
"""
import logging
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request, g
from database import db
from api.models import Product, Customer, Invoice, InvoiceItem, StoreProfile

logger = logging.getLogger(__name__)

api_bp = Blueprint('api', __name__, url_prefix='/api')


# ─── Helpers ───────────────────────────────────────────────────────────────────

def error_response(message: str, status_code: int = 400):
    """Return a structured JSON error response."""
    return jsonify({"error": message}), status_code


def validate_required_string(data: dict, field: str) -> str | None:
    """Return an error message if the field is missing or blank."""
    value = data.get(field)
    if not value or not str(value).strip():
        return f"'{field}' is required and cannot be empty"
    return None


@api_bp.before_request
def require_user():
    if request.endpoint == 'api.health_check' or request.method == 'OPTIONS':
        return
    user_id = request.headers.get("X-User-Id")
    if not user_id:
        return error_response("Unauthorized: Missing User ID. Please login via Clerk.", 401)
    g.user_id = user_id


# ─── Health ────────────────────────────────────────────────────────────────────

@api_bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "StockIntel API is running"}), 200


# ─── Products ─────────────────────────────────────────────────────────────────

@api_bp.route('/products', methods=['GET'])
def get_products():
    products = Product.query.filter_by(user_id=g.user_id).order_by(Product.created_at.desc()).all()
    return jsonify([p.to_dict() for p in products]), 200


@api_bp.route('/products', methods=['POST'])
def add_product():
    data = request.json
    if not data:
        return error_response("Request body is required")

    # Validate name
    err = validate_required_string(data, 'name')
    if err:
        return error_response(err)

    # Validate price
    price = data.get('price')
    if price is None or not isinstance(price, (int, float)) or price <= 0:
        return error_response("'price' must be a positive number")

    # Validate stock
    stock = data.get('stock', 0)
    if not isinstance(stock, (int, float)) or stock < 0:
        return error_response("'stock' must be a non-negative integer")
    stock = int(stock)

    new_product = Product(
        user_id=g.user_id,
        name=str(data['name']).strip(),
        barcode=str(data.get('barcode', '')).strip() or None,
        price=float(price),
        stock=stock,
        supplier=str(data.get('supplier', '')).strip() or None,
    )
    new_product.update_status()

    db.session.add(new_product)
    db.session.commit()
    logger.info(f"Product created: {new_product.name} (₹{new_product.price})")
    return jsonify(new_product.to_dict()), 201


@api_bp.route('/products/<product_id>', methods=['PUT'])
def update_product(product_id):
    """Update an existing product's name, price, or stock."""
    product = Product.query.filter_by(id=product_id, user_id=g.user_id).first()
    if not product:
        return error_response("Product not found", 404)

    data = request.json
    if not data:
        return error_response("Request body is required")

    if 'name' in data:
        name = str(data['name']).strip()
        if not name:
            return error_response("'name' cannot be empty")
        product.name = name

    if 'price' in data:
        price = data['price']
        if not isinstance(price, (int, float)) or price <= 0:
            return error_response("'price' must be a positive number")
        product.price = float(price)

    if 'stock' in data:
        stock = data['stock']
        if not isinstance(stock, (int, float)) or stock < 0:
            return error_response("'stock' must be a non-negative integer")
        product.stock = int(stock)

    if 'barcode' in data:
        product.barcode = str(data['barcode']).strip() or None

    if 'supplier' in data:
        product.supplier = str(data['supplier']).strip() or None

    product.update_status()
    db.session.commit()
    logger.info(f"Product updated: {product.name}")
    return jsonify(product.to_dict()), 200

# ─── Customers ────────────────────────────────────────────────────────────────

@api_bp.route('/customers', methods=['GET'])
def get_customers():
    customers = Customer.query.filter_by(user_id=g.user_id).all()
    return jsonify([c.to_dict() for c in customers]), 200


@api_bp.route('/customers', methods=['POST'])
def add_customer():
    data = request.json
    if not data:
        return error_response("Request body is required")

    for field in ['name', 'contact']:
        err = validate_required_string(data, field)
        if err:
            return error_response(err)

    new_customer = Customer(
        user_id=g.user_id,
        name=str(data['name']).strip(),
        contact=str(data['contact']).strip(),
        total_spend=float(data.get('spend', 0.0)),
        last_order=data.get('lastOrder', 'Just now'),
        risk=data.get('risk', 'low'),
        risk_reason=data.get('riskReason'),
    )
    db.session.add(new_customer)
    db.session.commit()
    logger.info(f"Customer created: {new_customer.name}")
    return jsonify(new_customer.to_dict()), 201


# ─── Invoices ─────────────────────────────────────────────────────────────────

@api_bp.route('/invoices', methods=['GET'])
def get_invoices():
    invoices = Invoice.query.filter_by(user_id=g.user_id).order_by(Invoice.created_at.desc()).all()
    return jsonify([inv.to_dict() for inv in invoices]), 200


@api_bp.route('/invoices', methods=['POST'])
def create_invoice():
    """
    Create an invoice and atomically deduct stock for each line item.
    """
    data = request.json
    if not data:
        return error_response("Request body is required")

    err = validate_required_string(data, 'customer_name')
    if err:
        return error_response(err)

    items_data = data.get('items', [])
    if not items_data or not isinstance(items_data, list) or len(items_data) == 0:
        return error_response("'items' array is required and must contain at least one item")

    # Validate each item and check stock availability
    total_amount = 0.0
    invoice_items = []

    for i, item in enumerate(items_data):
        # Validate item fields
        if not item.get('product_name') or not str(item['product_name']).strip():
            return error_response(f"Item {i+1}: 'product_name' is required")

        quantity = item.get('quantity', 0)
        if not isinstance(quantity, (int, float)) or quantity <= 0:
            return error_response(f"Item {i+1}: 'quantity' must be a positive number")
        quantity = int(quantity)

        unit_price = item.get('unit_price', 0)
        if not isinstance(unit_price, (int, float)) or unit_price <= 0:
            return error_response(f"Item {i+1}: 'unit_price' must be a positive number")

        # Check stock if product_id is provided
        product_id = item.get('product_id')
        if product_id:
            product = db.session.query(Product).filter_by(id=product_id, user_id=g.user_id).first()
            if not product:
                return error_response(f"Item {i+1}: Product '{product_id}' not found", 404)
            if product.stock < quantity:
                return error_response(
                    f"Item {i+1}: Insufficient stock for '{product.name}'. "
                    f"Available: {product.stock}, Requested: {quantity}"
                )
            # Deduct stock
            product.stock -= quantity
            product.update_status()

        line_total = quantity * float(unit_price)
        total_amount += line_total

        invoice_items.append(InvoiceItem(
            product_id=product_id if product_id else None,
            product_name=str(item['product_name']).strip(),
            quantity=quantity,
            unit_price=float(unit_price),
        ))

    # Create the invoice
    new_invoice = Invoice(
        user_id=g.user_id,
        customer_name=str(data['customer_name']).strip(),
        total_amount=round(total_amount, 2),
        status=data.get('status', 'pending'),
        payment_method=data.get('payment_method')
    )
    new_invoice.items = invoice_items

    # ─── Update/Create Customer context ───
    customer_name = str(data['customer_name']).strip()
    customer = Customer.query.filter_by(name=customer_name, user_id=g.user_id).first()
    
    if not customer:
        customer = Customer(
            user_id=g.user_id,
            name=customer_name,
            contact="No Contact Provided",
            total_spend=new_invoice.total_amount,
            last_order=datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M'),
            risk='low'
        )
        db.session.add(customer)
    else:
        customer.total_spend += new_invoice.total_amount
        customer.last_order = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M')

    db.session.add(new_invoice)
    db.session.commit()
    logger.info(f"Invoice created for {new_invoice.customer_name}: ₹{new_invoice.total_amount}")
    return jsonify(new_invoice.to_dict()), 201


# ─── Store Settings ─────────────────────────────────────────────────────────────

@api_bp.route('/settings', methods=['GET'])
def get_settings():
    profile = StoreProfile.query.filter_by(user_id=g.user_id).first()
    if profile:
        return jsonify(profile.to_dict()), 200
    # Return defaults if not found
    return jsonify({'shop_name': 'SmartBilling', 'address': '123 Enterprise Avenue\nTech District', 'phone': ''}), 200

@api_bp.route('/settings', methods=['POST'])
def update_settings():
    data = request.json
    shop_name = data.get('shop_name', 'SmartBilling')
    address = data.get('address', '')
    phone = data.get('phone', '')

    profile = StoreProfile.query.filter_by(user_id=g.user_id).first()
    if not profile:
        profile = StoreProfile(user_id=g.user_id)
        db.session.add(profile)
    
    profile.shop_name = shop_name
    profile.address = address
    profile.phone = phone
    db.session.commit()
    return jsonify(profile.to_dict()), 200


# ─── Dashboard Stats ──────────────────────────────────────────────────────────

@api_bp.route('/dashboard/stats', methods=['GET'])
def dashboard_stats():
    """
    Returns aggregated statistics for the dashboard overview cards.
    All values are computed live from the database — no mock data.
    """
    total_revenue = db.session.query(
        db.func.coalesce(db.func.sum(Invoice.total_amount), 0)
    ).filter(Invoice.status == 'paid', Invoice.user_id == g.user_id).scalar()

    total_products = Product.query.filter_by(user_id=g.user_id).count()

    low_stock_count = Product.query.filter(
        Product.status.in_(['low_stock', 'out_of_stock']),
        Product.user_id == g.user_id
    ).count()

    active_invoices = Invoice.query.filter(
        Invoice.status == 'pending',
        Invoice.user_id == g.user_id
    ).count()

    return jsonify({
        "total_revenue": round(float(total_revenue), 2),
        "total_products": total_products,
        "low_stock_count": low_stock_count,
        "active_invoices": active_invoices,
    }), 200


# ─── Analytics ─────────────────────────────────────────────────────────────────

@api_bp.route('/analytics/revenue', methods=['GET'])
def analytics_revenue():
    """
    Returns monthly revenue aggregated from paid invoices.
    """
    try:
        invoices = Invoice.query.filter_by(status='paid', user_id=g.user_id).all()

        # Aggregate by month name
        monthly = {}
        for inv in invoices:
            # Ensure it's a datetime object (SQLite might return strings)
            dt = inv.created_at
            if isinstance(dt, str):
                from dateutil import parser
                dt = parser.parse(dt)
            
            month_name = dt.strftime('%b')
            monthly[month_name] = monthly.get(month_name, 0) + inv.total_amount

        all_months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        result = [{"name": m, "revenue": round(monthly.get(m, 0), 2)} for m in all_months]
        return jsonify(result), 200
    except Exception as e:
        logger.error(f"Revenue analytics crash: {e}")
        return jsonify({"error": str(e), "trace": "Revenue route failed"}), 500


@api_bp.route('/analytics/stock', methods=['GET'])
def analytics_stock():
    """
    Returns per-product stock levels for the Analytics bar chart.
    """
    try:
        products = Product.query.filter_by(user_id=g.user_id).order_by(Product.stock.desc()).limit(10).all()
        result = [{"name": p.name, "count": p.stock} for p in products]
        return jsonify(result), 200
    except Exception as e:
        logger.error(f"Stock analytics crash: {e}")
        return jsonify({"error": str(e)}), 500


@api_bp.route('/analytics/forecast', methods=['GET'])
def analytics_forecast():
    """
    AI Stock Forecast Engine with intelligent sell-rate calculation and risk assessment.
    """
    try:
        products = Product.query.filter_by(user_id=g.user_id).all()
        if not products:
            return jsonify([]), 200

        forecasts = []
        now = datetime.now(timezone.utc)

        for product in products:
            # Gather all invoice items for this product
            sold_items = db.session.query(
                InvoiceItem.quantity, Invoice.created_at
            ).join(Invoice, InvoiceItem.invoice_id == Invoice.id).filter(
                InvoiceItem.product_id == product.id,
                Invoice.user_id == g.user_id
            ).all()

            total_sold = sum(item.quantity for item in sold_items)
            
            if sold_items and total_sold > 0:
                # Find the date range of sales
                dates = []
                for item in sold_items:
                    d = item.created_at
                    # Handle cases where SQLite might return a string instead of a datetime object
                    if isinstance(d, str):
                        from dateutil import parser
                        d = parser.parse(d)
                    # Ensure timezone awareness for comparison
                    if d.tzinfo is None:
                        d = d.replace(tzinfo=timezone.utc)
                    dates.append(d)
                
                first_sale = min(dates)
                days_active = max((now - first_sale).days, 1)
                daily_rate = total_sold / days_active
                
                if daily_rate > 0 and product.stock > 0:
                    days_remaining = product.stock / daily_rate
                elif product.stock <= 0:
                    days_remaining = 0
                else:
                    days_remaining = 999  # essentially infinite
            else:
                # No sales history — use heuristic based on stock levels
                daily_rate = 0
                if product.stock <= 0:
                    days_remaining = 0
                elif product.stock <= 5:
                    days_remaining = 3   # assume high risk/fast mover
                elif product.stock <= 15:
                    days_remaining = 14
                else:
                    days_remaining = 60

            # Determine risk level and generate recommendation
            if days_remaining <= 0:
                risk = 'critical'
                recommendation = f'OUT OF STOCK. Reorder {product.name} immediately.'
            elif days_remaining <= 7:
                risk = 'critical'
                reorder_qty = max(int(daily_rate * 30), 10)
                recommendation = f'Only ~{int(days_remaining)} days left. Reorder {reorder_qty} units now.'
            elif days_remaining <= 21:
                risk = 'warning'
                reorder_qty = max(int(daily_rate * 30), 10)
                recommendation = f'Stock out in ~{int(days_remaining)} days. Plan to reorder {reorder_qty} units.'
            else:
                risk = 'healthy'
                recommendation = f'Sufficient stock for ~{int(days_remaining)} days at current sell rate.'

            forecasts.append({
                'product_id': product.id,
                'product_name': product.name,
                'current_stock': product.stock,
                'daily_sell_rate': round(daily_rate, 2),
                'days_remaining': round(days_remaining, 1),
                'total_sold': total_sold,
                'risk': risk,
                'recommendation': recommendation,
            })

        # Sort by risk: critical first, then warning, then healthy
        risk_order = {'critical': 0, 'warning': 1, 'healthy': 2}
        forecasts.sort(key=lambda f: (risk_order.get(f['risk'], 3), f['days_remaining']))

        return jsonify(forecasts), 200
    except Exception as e:
        logger.error(f"Forecast analytics crash: {e}", exc_info=True)
        return jsonify({"error": str(e), "type": "ForecastError"}), 500
