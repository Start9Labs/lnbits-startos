FROM lnbits/lnbits:v1.7.1

# CLNRestWallet omits deschashonly, breaking Lightning addresses and zaps (lnbits/lnbits#4397).
# Drop once an LNbits release carries the fix (#95); the grep fails the build if the line moves.
RUN sed -i 's|^\(\s*\)data\["description"\] = unhashed_description.decode()$|&\n\1data["deschashonly"] = True|' /app/lnbits/wallets/clnrest.py && \
  grep -q 'data\["deschashonly"\] = True' /app/lnbits/wallets/clnrest.py

RUN apt-get update && \
  apt-get install -y --no-install-recommends \
  ca-certificates \
  sqlite3 && \
  apt-get clean && \
  rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

RUN uv pip install --python /app/.venv/bin/python --no-cache 'pillow>=13.0.0,<14'

WORKDIR /app/
