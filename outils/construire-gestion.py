#!/usr/bin/env python3
"""Fabrique gestion/index.html (site) à partir de apps-script/GestionPage.html.
Usage : python3 outils/construire-gestion.py"""
import pathlib, re
racine = pathlib.Path(__file__).resolve().parent.parent
gs = (racine / 'apps-script/Gestion.gs').read_text()
client = re.search(r"CLIENT_ID_GOOGLE\s*=\s*'([^']*)'", gs).group(1)
api = 'https://script.google.com/macros/s/AKfycbyuo-IokguNZmD0epo6HZo4D2hUGrD7oqYiKnBEp_Tf_irjLhxeRoZ7rB96rG4BJn0D/exec'
src = (racine / 'apps-script/GestionPage.html').read_text()
tete = f'''<head>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0a0907">
<meta name="apple-mobile-web-app-title" content="Espace DJ">
<link rel="apple-touch-icon" href="../assets/icone-espace-dj.png">
<link rel="icon" href="../assets/icone-espace-dj.png">
<link rel="manifest" href="manifest.webmanifest">
<script>window.ESPACE_API={api!r};window.ESPACE_CLIENT_ID={client!r};</script>
<script src="https://accounts.google.com/gsi/client" async onload="window.dispatchEvent(new Event('gsi-pret'))"></script>'''
assert src.count('<head>') == 1
out = src.replace('<head>', tete, 1).replace('<title>DJ Louise · Gestion</title>', '<title>Espace DJ</title>')
(racine / 'gestion/index.html').write_text(out.replace('<html lang="fr">', '<html lang="fr">\n<!-- Fichier généré par outils/construire-gestion.py : modifier apps-script/GestionPage.html -->', 1))
print('ok, client id:', client or '(vide)')
