from database import engine

try:
    with engine.connect() as connection:
        print("CYBERSENTINEL : CONNEXION MYSQL REUSSIE !")
except Exception as e:
    print("ERREUR :", e)