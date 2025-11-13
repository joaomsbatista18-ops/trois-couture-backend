const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Inicializar banco de dados SQLite
const dbPath = path.join(__dirname, 'trois_couture.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar ao banco de dados:', err);
  } else {
    console.log('✅ Conectado ao banco de dados SQLite');
    initializeDatabase();
  }
});

// Inicializar tabelas
function initializeDatabase() {
  // Tabela de produtos
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela products:', err);
    else console.log('✅ Tabela products criada/verificada');
  });

  // Tabela de pedidos
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      payment_method TEXT,
      total_price REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela orders:', err);
    else console.log('✅ Tabela orders criada/verificada');
  });

  // Tabela de itens do pedido
  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela order_items:', err);
    else console.log('✅ Tabela order_items criada/verificada');
  });

  // Inserir produtos de exemplo se não existirem
  insertDefaultProducts();
}

// Inserir produtos de exemplo
function insertDefaultProducts() {
  const products = [
    { name: 'Forra de Ovo de Bebé', category: 'Forras', description: 'Forra confortável e macia para ovo de bebé. Tecido 100% algodão.', price: 35.99 },
    { name: 'Forra de Carrinho de Bebé', category: 'Forras', description: 'Forra acolchoada para carrinho. Protege e aquece o bebé.', price: 45.99 },
    { name: 'Forra de Alcofa', category: 'Forras', description: 'Forra suave para alcofa. Padrão floral delicado.', price: 39.99 },
    { name: 'Forra de Cadeira Automóvel', category: 'Forras', description: 'Forra de proteção para cadeira de carro. Fácil de limpar.', price: 49.99 },
    { name: 'Conjunto Cama de Bebé', category: 'Cama', description: 'Conjunto completo de roupa de cama. Inclui lençol, colcha e almofada.', price: 89.99 },
    { name: 'Ninho de Bebé', category: 'Ninhos', description: 'Ninho aconchegante e seguro. Ideal para recém-nascidos.', price: 59.99 },
    { name: 'Mochila para Bebé', category: 'Mochilas', description: 'Mochila ergonómica para transportar bebé. Muito confortável.', price: 79.99 },
    { name: 'Mala de Maternidade', category: 'Malas', description: 'Mala espaçosa para levar tudo o que precisa. Vários compartimentos.', price: 69.99 },
    { name: 'Porta-Documentos de Bebé', category: 'Acessórios', description: 'Organizador de documentos e cartões. Prático e elegante.', price: 24.99 },
    { name: 'Muda-Fraldas Portátil', category: 'Acessórios', description: 'Muda-fraldas compacto e fácil de transportar.', price: 34.99 },
    { name: 'Necessaire de Bebé', category: 'Acessórios', description: 'Necessaire com vários compartimentos para higiene do bebé.', price: 29.99 },
    { name: 'Porta-Toalhitas', category: 'Acessórios', description: 'Porta-toalhitas reutilizável e eco-friendly.', price: 19.99 }
  ];

  db.all('SELECT COUNT(*) as count FROM products', (err, rows) => {
    if (err) {
      console.error('Erro ao verificar produtos:', err);
      return;
    }

    if (rows[0].count === 0) {
      products.forEach(product => {
        db.run(
          'INSERT INTO products (name, category, description, price) VALUES (?, ?, ?, ?)',
          [product.name, product.category, product.description, product.price],
          (err) => {
            if (err) console.error('Erro ao inserir produto:', err);
          }
        );
      });
      console.log('✅ Produtos de exemplo inseridos');
    }
  });
}

// ROTAS API

// GET - Listar todos os produtos
app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// GET - Listar produtos por categoria
app.get('/api/products/category/:category', (req, res) => {
  const { category } = req.params;
  db.all('SELECT * FROM products WHERE category = ?', [category], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// GET - Obter um produto específico
app.get('/api/products/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else if (!row) {
      res.status(404).json({ error: 'Produto não encontrado' });
    } else {
      res.json(row);
    }
  });
});

// POST - Criar novo pedido
app.post('/api/orders', (req, res) => {
  const { customer_name, customer_email, customer_phone, address, city, postal_code, payment_method, items, total_price } = req.body;

  // Validar dados
  if (!customer_name || !customer_email || !address || !city || !postal_code || !items || items.length === 0) {
    return res.status(400).json({ error: 'Dados incompletos' });
  }

  // Inserir pedido
  db.run(
    'INSERT INTO orders (customer_name, customer_email, customer_phone, address, city, postal_code, payment_method, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [customer_name, customer_email, customer_phone, address, city, postal_code, payment_method, total_price],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const orderId = this.lastID;

      // Inserir itens do pedido
      let itemsInserted = 0;
      items.forEach(item => {
        db.run(
          'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
          [orderId, item.product_id, item.quantity, item.price],
          (err) => {
            if (err) console.error('Erro ao inserir item do pedido:', err);
            itemsInserted++;

            // Se todos os itens foram inseridos, enviar resposta
            if (itemsInserted === items.length) {
              res.status(201).json({
                id: orderId,
                message: 'Pedido criado com sucesso',
                customer_name,
                customer_email,
                total_price
              });
            }
          }
        );
      });
    }
  );
});

// GET - Listar todos os pedidos
app.get('/api/orders', (req, res) => {
  db.all('SELECT * FROM orders ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// GET - Obter um pedido específico com itens
app.get('/api/orders/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM orders WHERE id = ?', [id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    db.all('SELECT * FROM order_items WHERE order_id = ?', [id], (err, items) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ ...order, items });
    });
  });
});

// PUT - Atualizar status do pedido
app.put('/api/orders/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status é obrigatório' });
  }

  db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }
    res.json({ message: 'Pedido atualizado com sucesso' });
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Servidor Trois Couture Backend está funcionando!' });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor Trois Couture Backend rodando em http://localhost:${PORT}`);
  console.log(`📊 API disponível em http://localhost:${PORT}/api`);
  console.log(`✅ Health check: http://localhost:${PORT}/api/health\n`);
});
