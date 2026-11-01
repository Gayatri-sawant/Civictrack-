from backend.app.database import engine

try:
    connection = engine.connect()

    print("MySQL connected successfully!")

    connection.close()

except Exception as e:
    print("MySQL connection failed!")
    print(e)