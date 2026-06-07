#!/bin/bash
# FinanceFlow - Setup Script for Local Development
# This script sets up the application with PostgreSQL

set -e

echo "🚀 FinanceFlow - Configuração Local"
echo "===================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Check for Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker não encontrado. Instale o Docker primeiro.${NC}"
    echo "   https://docs.docker.com/get-docker/"
    exit 1
fi

if ! command -v docker compose &> /dev/null && ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose não encontrado.${NC}"
    exit 1
fi

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js não encontrado. Instale o Node.js 18+ primeiro.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Pré-requisitos encontrados${NC}"
echo ""

# Step 1: Copy PostgreSQL schema
echo -e "${YELLOW}📋 Etapa 1: Configurando schema PostgreSQL...${NC}"
cp prisma/schema.postgresql.prisma prisma/schema.prisma
echo -e "${GREEN}✅ Schema PostgreSQL ativado${NC}"

# Step 2: Start PostgreSQL with Docker
echo ""
echo -e "${YELLOW}🐳 Etapa 2: Iniciando PostgreSQL com Docker...${NC}"

# Check if container already exists
if docker ps -a --format '{{.Names}}' | grep -q 'financeflow-db'; then
    echo "Container financeflow-db já existe. Iniciando..."
    docker start financeflow-db || true
else
    docker compose up -d postgres
fi

# Wait for PostgreSQL to be ready
echo "Aguardando PostgreSQL ficar disponível..."
for i in $(seq 1 30); do
    if docker exec financeflow-db pg_isready -U postgres &> /dev/null; then
        echo -e "${GREEN}✅ PostgreSQL está rodando!${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}❌ Timeout aguardando PostgreSQL${NC}"
        exit 1
    fi
    sleep 1
done

# Step 3: Configure environment
echo ""
echo -e "${YELLOW}⚙️ Etapa 3: Configurando variáveis de ambiente...${NC}"

if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${GREEN}✅ .env criado a partir do .env.example${NC}"
else
    echo ".env já existe. Verificando..."
    if ! grep -q "postgresql" .env; then
        echo "Atualizando DATABASE_URL para PostgreSQL..."
        sed -i 's|DATABASE_URL=.*|DATABASE_URL="postgresql://postgres:postgres@localhost:5432/financeflow?schema=public"|' .env
    fi
    echo -e "${GREEN}✅ .env configurado${NC}"
fi

# Step 4: Install dependencies
echo ""
echo -e "${YELLOW}📦 Etapa 4: Instalando dependências...${NC}"
npm install
echo -e "${GREEN}✅ Dependências instaladas${NC}"

# Step 5: Generate Prisma Client and push schema
echo ""
echo -e "${YELLOW}🗄️ Etapa 5: Configurando banco de dados...${NC}"
npx prisma generate
npx prisma db push
echo -e "${GREEN}✅ Banco de dados configurado${NC}"

# Step 6: Seed categories
echo ""
echo -e "${YELLOW}🌱 Etapa 6: Criando categorias padrão...${NC}"
curl -s -X POST http://localhost:3000/api/categories/seed 2>/dev/null || echo "Execute 'npm run dev' e depois chame POST /api/categories/seed para criar categorias"
echo -e "${GREEN}✅ Setup completo!${NC}"

echo ""
echo -e "${GREEN}🎉 FinanceFlow está pronto!${NC}"
echo ""
echo "Para iniciar o servidor de desenvolvimento:"
echo "  npm run dev"
echo ""
echo "Acesse: http://localhost:3000"
echo ""
echo "Para parar o PostgreSQL:"
echo "  docker compose stop postgres"
echo ""
echo "Para resetar o banco:"
echo "  npx prisma migrate reset"
