"""
Flask application entry point for the Smart Billing & Stock Intelligence System.

- Initializes Flask, CORS, and SQLAlchemy
- Registers API blueprint
- Creates database tables on startup
- Exposes `app` for Vercel Serverless Functions
"""
import os
import sys
import logging

# Add backend dir to python path for imports in Vercel
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from flask import Flask
from flask_cors import CORS
from database import db, init_db
from api.routes import api_bp
from dotenv import load_dotenv

load_dotenv()

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
)
logger = logging.getLogger(__name__)

# ─── App Factory ──────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)

init_db(app)
app.register_blueprint(api_bp)

# ─── Database Initialization ─────────────────────────────────────────────────
with app.app_context():
    db.create_all()
    logger.info("Database tables created successfully")


# ─── Run ──────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8000)
