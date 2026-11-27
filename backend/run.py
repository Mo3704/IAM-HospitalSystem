from app import create_app

app = create_app()

if __name__ == '__main__':
    print("🏥 Hospital Management System API")
    print("=" * 40)
    print("Server starting on http://localhost:5000")
    print("API endpoints available at /api/*")
    print("=" * 40)
    app.run(host='0.0.0.0', port=5000, debug=True)
