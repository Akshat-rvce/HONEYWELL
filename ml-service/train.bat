@echo off
cd /d "%~dp0"
echo Starting training... > train.log
venv\Scripts\python.exe src\training\train_accent_classifier.py --data-root data\prototype_extended --epochs 10 --checkpoint-path checkpoints\prototype.pt >> train.log 2>&1
echo Done! >> train.log
