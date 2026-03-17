#!/usr/bin/env bash
set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  SHRTN — URL Shortener Setup${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

command -v docker >/dev/null 2>&1 || { echo -e "${RED}Docker is required. Install from https://docker.com${NC}"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo -e "${RED}Python 3 is required.${NC}"; exit 1; }
command -v node >/dev/null 2>&1 || { echo -e "${RED}Node.js is required. Install from https://nodejs.org${NC}"; exit 1; }
command -v npm >/dev/null 2>&1 || { echo -e "${RED}npm is required.${NC}"; exit 1; }

echo -e "${GREEN}✓ All prerequisites found${NC}"
echo ""

# Start Docker services
echo -e "${YELLOW}Starting PostgreSQL and Redis via Docker...${NC}"
docker compose up -d
echo -e "${GREEN}✓ Docker services started${NC}"

# Wait for Postgres to be ready
echo -e "${YELLOW}Waiting for PostgreSQL to be ready...${NC}"
sleep 3
until docker exec urlshortener_db pg_isready -U urluser -d urlshortener >/dev/null 2>&1; do
  sleep 1
done
echo -e "${GREEN}✓ PostgreSQL is ready${NC}"

# Backend setup
echo ""
echo -e "${YELLOW}Setting up backend...${NC}"
cd backend

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo -e "${GREEN}✓ Created backend/.env from example${NC}"
fi

python3 -m venv venv
source venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt
echo -e "${GREEN}✓ Backend dependencies installed${NC}"

cd ..

# Frontend setup
echo ""
echo -e "${YELLOW}Setting up frontend...${NC}"
cd frontend
npm install --silent
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
cd ..

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  Setup complete! 🚀${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "Run the app:"
echo ""
echo -e "  ${YELLOW}Terminal 1 (backend):${NC}"
echo "    cd backend && source venv/bin/activate && python main.py"
echo ""
echo -e "  ${YELLOW}Terminal 2 (frontend):${NC}"
echo "    cd frontend && npm run dev"
echo ""
echo -e "  ${YELLOW}Open:${NC}  http://localhost:3000"
echo -e "  ${YELLOW}API Docs:${NC}  http://localhost:8000/docs"
echo ""
