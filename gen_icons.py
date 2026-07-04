from PIL import Image, ImageDraw

def create_home_icon(path, color, active=False):
    img = Image.new('RGBA', (81, 81), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    if active:
        draw.polygon([(40, 15), (65, 40), (40, 65), (15, 40)], fill=color, outline=color, width=3)
    else:
        draw.polygon([(40, 15), (65, 40), (40, 65), (15, 40)], outline=color, width=3)
    img.save(path)

def create_holdings_icon(path, color, active=False):
    img = Image.new('RGBA', (81, 81), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    if active:
        draw.rectangle([20, 20, 61, 35], fill=color, outline=color, width=2)
        draw.rectangle([20, 40, 50, 55], fill=color, outline=color, width=2)
    else:
        draw.rectangle([20, 20, 61, 35], outline=color, width=2)
        draw.rectangle([20, 40, 50, 55], outline=color, width=2)
    img.save(path)

def create_calendar_icon(path, color, active=False):
    img = Image.new('RGBA', (81, 81), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    if active:
        draw.rectangle([20, 20, 61, 61], fill=color, outline=color, width=2)
        draw.rectangle([25, 20, 30, 35], fill=color, outline=color, width=2)
        draw.rectangle([51, 20, 56, 35], fill=color, outline=color, width=2)
    else:
        draw.rectangle([20, 20, 61, 61], outline=color, width=2)
        draw.rectangle([25, 20, 30, 35], outline=color, width=2)
        draw.rectangle([51, 20, 56, 35], outline=color, width=2)
    img.save(path)

def create_mine_icon(path, color, active=False):
    img = Image.new('RGBA', (81, 81), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    if active:
        draw.ellipse([25, 20, 56, 51], fill=color, outline=color, width=2)
        draw.rectangle([30, 50, 51, 61], fill=color, outline=color, width=2)
    else:
        draw.ellipse([25, 20, 56, 51], outline=color, width=2)
        draw.rectangle([30, 50, 51, 61], outline=color, width=2)
    img.save(path)

create_home_icon('tab-home.png', '#94A3B8')
create_home_icon('tab-home-active.png', '#2563EB', True)
create_holdings_icon('tab-holdings.png', '#94A3B8')
create_holdings_icon('tab-holdings-active.png', '#2563EB', True)
create_calendar_icon('tab-calendar.png', '#94A3B8')
create_calendar_icon('tab-calendar-active.png', '#2563EB', True)
create_mine_icon('tab-mine.png', '#94A3B8')
create_mine_icon('tab-mine-active.png', '#2563EB', True)
print('Icons created successfully')