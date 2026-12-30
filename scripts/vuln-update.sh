cd packages

cd backend
pnpm up --latest
rm -rf node_modules pnpm-lock.yaml
pnpm i

cd ../frontend
pnpm up --latest
rm -rf node_modules pnpm-lock.yaml
pnpm i

cd ../..
pnpm up --latest
rm -rf node_modules pnpm-lock.yaml
pnpm i