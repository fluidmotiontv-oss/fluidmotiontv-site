from flask import Flask, request, jsonify
import json
import os
from datetime import datetime

app = Flask(__name__)
LEDGER_FILE = "deniro9_ledger.json"

@app.route('/paypal-ipn', methods=['POST'])
def paypal_ipn():
    data = request.form.to_dict() or request.json or {}
    entry = {"timestamp": datetime.now().isoformat(), "payload": data}
    
    ledger = []
    if os.path.exists(LEDGER_FILE):
        try:
            with open(LEDGER_FILE, 'r') as f:
                ledger = json.load(f)
        except:
            ledger = []
            
    ledger.append(entry)
    with open(LEDGER_FILE, 'w') as f:
        json.dump(ledger, f, indent=2)
        
    print(f"[IPN] Transaction logged: {entry['timestamp']}")
    return jsonify({"status": "received"}), 200

@app.route('/api/v1/ledger', methods=['GET'])
def get_ledger():
    if os.path.exists(LEDGER_FILE):
        with open(LEDGER_FILE, 'r') as f:
            return jsonify(json.load(f))
    return jsonify([])

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
