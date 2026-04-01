from flask_sqlalchemy import SQLAlchemy
import os

db = SQLAlchemy()

def init_db(app):
    # Use SQLite by default for simple local dev, but allow PostgreSQL via env var
    database_url = os.environ.get('DATABASE_URL', 'sqlite:///stockintel.db')
    
    # SQLAlchemy 1.4+ requires postgresql:// instead of postgres://
    if database_url and database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql://", 1)
        
    app.config['SQLALCHEMY_DATABASE_URI'] = database_url
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    db.init_app(app)
