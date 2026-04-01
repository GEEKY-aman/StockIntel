"""
Automated tests for the Smart Billing & Stock Intelligence System API.

Run: python -m pytest test_api.py -v
Or:  python -m unittest test_api -v

Tests cover:
    - Health endpoint
    - Product CRUD with validation (rejects empty name, negative price/stock)
    - Customer CRUD with validation
    - Invoice creation with stock deduction
    - Invoice rejection on insufficient stock
    - Dashboard stats computation
    - Analytics endpoints
"""
import os
import sys
import unittest

# Add backend dir to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from api.index import app
from database import db


class BaseTestCase(unittest.TestCase):
    """Base test case with fresh in-memory SQLite database for each test."""

    def setUp(self):
        """Create a clean database before each test."""
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        app.config['TESTING'] = True
        self.client = app.test_client()

        with app.app_context():
            db.create_all()

    def tearDown(self):
        """Drop all tables after each test."""
        with app.app_context():
            db.session.remove()
            db.drop_all()


class TestHealthEndpoint(BaseTestCase):
    """Test the health check endpoint."""

    def test_health_returns_200(self):
        res = self.client.get('/api/health')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data['status'], 'healthy')


class TestProductEndpoints(BaseTestCase):
    """Test product CRUD operations and validation."""

    def _create_product(self, **kwargs):
        """Helper to create a product via POST."""
        payload = {'name': 'Test Widget', 'price': 999.0, 'stock': 50}
        payload.update(kwargs)
        return self.client.post('/api/products', json=payload)

    def test_create_valid_product(self):
        res = self._create_product()
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertEqual(data['name'], 'Test Widget')
        self.assertEqual(data['price'], 999.0)
        self.assertEqual(data['stock'], 50)
        self.assertEqual(data['status'], 'in_stock')

    def test_create_product_low_stock(self):
        res = self._create_product(stock=5)
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.get_json()['status'], 'low_stock')

    def test_create_product_out_of_stock(self):
        res = self._create_product(stock=0)
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.get_json()['status'], 'out_of_stock')

    def test_reject_empty_name(self):
        res = self._create_product(name='')
        self.assertEqual(res.status_code, 400)
        self.assertIn('error', res.get_json())

    def test_reject_missing_name(self):
        res = self.client.post('/api/products', json={'price': 100, 'stock': 10})
        self.assertEqual(res.status_code, 400)

    def test_reject_negative_price(self):
        res = self._create_product(price=-50)
        self.assertEqual(res.status_code, 400)
        self.assertIn('price', res.get_json()['error'])

    def test_reject_zero_price(self):
        res = self._create_product(price=0)
        self.assertEqual(res.status_code, 400)

    def test_reject_negative_stock(self):
        res = self._create_product(stock=-1)
        self.assertEqual(res.status_code, 400)
        self.assertIn('stock', res.get_json()['error'])

    def test_get_all_products(self):
        self._create_product(name='Product A')
        self._create_product(name='Product B')
        res = self.client.get('/api/products')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.get_json()), 2)

    def test_reject_empty_body(self):
        res = self.client.post('/api/products', data='', content_type='application/json')
        self.assertEqual(res.status_code, 400)


class TestCustomerEndpoints(BaseTestCase):
    """Test customer CRUD operations and validation."""

    def _create_customer(self, **kwargs):
        payload = {'name': 'Test Corp', 'contact': 'test@corp.com'}
        payload.update(kwargs)
        return self.client.post('/api/customers', json=payload)

    def test_create_valid_customer(self):
        res = self._create_customer()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.get_json()['name'], 'Test Corp')

    def test_reject_empty_name(self):
        res = self._create_customer(name='')
        self.assertEqual(res.status_code, 400)

    def test_reject_empty_contact(self):
        res = self._create_customer(contact='')
        self.assertEqual(res.status_code, 400)

    def test_get_all_customers(self):
        self._create_customer(name='A Corp')
        self._create_customer(name='B Corp')
        res = self.client.get('/api/customers')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.get_json()), 2)


class TestInvoiceEndpoints(BaseTestCase):
    """Test invoice creation, stock deduction, and validation."""

    def _seed_product(self, name='Widget', price=500.0, stock=20):
        """Create a product and return its ID."""
        res = self.client.post('/api/products', json={
            'name': name, 'price': price, 'stock': stock,
        })
        return res.get_json()['id']

    def test_create_invoice_deducts_stock(self):
        pid = self._seed_product(stock=20)
        res = self.client.post('/api/invoices', json={
            'customer_name': 'Acme',
            'items': [{'product_id': pid, 'product_name': 'Widget', 'quantity': 5, 'unit_price': 500.0}],
        })
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.get_json()['total_amount'], 2500.0)

        # Verify stock was deducted
        products = self.client.get('/api/products').get_json()
        widget = next(p for p in products if p['id'] == pid)
        self.assertEqual(widget['stock'], 15)

    def test_reject_insufficient_stock(self):
        pid = self._seed_product(stock=3)
        res = self.client.post('/api/invoices', json={
            'customer_name': 'Acme',
            'items': [{'product_id': pid, 'product_name': 'Widget', 'quantity': 10, 'unit_price': 500.0}],
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn('Insufficient stock', res.get_json()['error'])

    def test_reject_no_items(self):
        res = self.client.post('/api/invoices', json={
            'customer_name': 'Acme',
            'items': [],
        })
        self.assertEqual(res.status_code, 400)

    def test_reject_missing_customer_name(self):
        res = self.client.post('/api/invoices', json={
            'customer_name': '',
            'items': [{'product_name': 'X', 'quantity': 1, 'unit_price': 100}],
        })
        self.assertEqual(res.status_code, 400)

    def test_get_invoices(self):
        pid = self._seed_product()
        self.client.post('/api/invoices', json={
            'customer_name': 'Acme',
            'items': [{'product_id': pid, 'product_name': 'Widget', 'quantity': 1, 'unit_price': 500.0}],
        })
        res = self.client.get('/api/invoices')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.get_json()), 1)


class TestDashboardStats(BaseTestCase):
    """Test the dashboard aggregation endpoint."""

    def test_stats_empty_db(self):
        res = self.client.get('/api/dashboard/stats')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data['total_revenue'], 0)
        self.assertEqual(data['total_products'], 0)
        self.assertEqual(data['low_stock_count'], 0)
        self.assertEqual(data['active_invoices'], 0)

    def test_stats_with_data(self):
        # Create products
        self.client.post('/api/products', json={'name': 'A', 'price': 100, 'stock': 50})
        self.client.post('/api/products', json={'name': 'B', 'price': 200, 'stock': 3})

        res = self.client.get('/api/dashboard/stats')
        data = res.get_json()
        self.assertEqual(data['total_products'], 2)
        self.assertEqual(data['low_stock_count'], 1)  # B has stock=3 → low_stock


class TestAnalyticsEndpoints(BaseTestCase):
    """Test analytics data endpoints."""

    def test_revenue_analytics_returns_12_months(self):
        res = self.client.get('/api/analytics/revenue')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data), 12)
        self.assertEqual(data[0]['name'], 'Jan')

    def test_stock_analytics(self):
        self.client.post('/api/products', json={'name': 'X', 'price': 100, 'stock': 50})
        res = self.client.get('/api/analytics/stock')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]['name'], 'X')
        self.assertEqual(data[0]['count'], 50)


if __name__ == '__main__':
    unittest.main()
